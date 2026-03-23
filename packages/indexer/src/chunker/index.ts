import { readFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { Glob } from "bun";
import { parseSync } from "oxc-parser";
import type { ChunkKind, CodeChunk, IndexOptions } from "../types.js";

interface AstNode {
  type: string;
  start: number;
  end: number;
  id?: { name: string } | null;
  declaration?: AstNode | null;
  declarations?: AstNode[];
  init?: AstNode | null;
  body?: AstNode | AstNode[];
  leadingComments?: Array<{ type: string; value: string }>;
  specifiers?: AstNode[];
  source?: { value: string };
}

export class Chunker {
  private options: IndexOptions;

  constructor(options: IndexOptions) {
    this.options = options;
  }

  getWorkspace(filePath: string): string {
    const parts = filePath.split("/");
    if (parts[0] === "packages" && parts[1]) return `packages/${parts[1]}`;
    if (parts[0] === "apps" && parts[1]) return `apps/${parts[1]}`;
    return parts[0] ?? "";
  }

  private hashContent(content: string): string {
    return Bun.hash(content).toString(36);
  }

  private byteToLine(source: string, offset: number): number {
    let line = 1;
    for (let i = 0; i < offset && i < source.length; i++) {
      if (source[i] === "\n") line++;
    }
    return line;
  }

  private detectKind(node: AstNode, filePath: string): ChunkKind {
    if (
      filePath.includes("modules/providers/") ||
      (filePath.includes("modules/") && filePath.includes("router"))
    )
      return "route";
    if (filePath.includes("db/tables/")) return "schema";
    if (filePath.includes("stores/") && filePath.endsWith(".store.ts")) return "store";
    if (filePath.endsWith(".vue")) return "component";
    if (filePath.includes("config")) return "config";

    switch (node.type) {
      case "FunctionDeclaration":
        return "function";
      case "ClassDeclaration":
        return "class";
      case "TSInterfaceDeclaration":
        return "interface";
      case "TSTypeAliasDeclaration":
        return "type";
      case "TSEnumDeclaration":
        return "enum";
      case "VariableDeclaration":
        if (node.declarations?.[0]?.init) {
          const init = node.declarations[0].init;
          if (init.type === "ArrowFunctionExpression" || init.type === "FunctionExpression")
            return "function";
        }
        return "const";
      default:
        return "other";
    }
  }

  private getSymbolName(node: AstNode, source: string): string {
    if (node.id?.name) return node.id.name;

    if (node.type === "VariableDeclaration" && node.declarations?.[0]) {
      const decl = node.declarations[0];
      if (decl.id?.name) return decl.id.name;
    }

    if (node.type === "ExportDefaultDeclaration") {
      const decl = node.declaration as AstNode | undefined;
      if (decl?.id?.name) return decl.id.name;
      return "default";
    }

    const line = source.slice(node.start, Math.min(node.end, node.start + 200));
    const match = line.match(
      /(?:export\s+)?(?:default\s+)?(?:function|class|const|type|interface|enum)\s+(\w+)/,
    );
    if (match?.[1]) return match[1];

    return "anonymous";
  }

  private getDocstring(node: AstNode, _source: string): string | undefined {
    const leadingComments = (
      node as unknown as {
        leadingComments?: Array<{ type: string; value: string }>;
      }
    ).leadingComments;
    if (leadingComments && leadingComments.length > 0) {
      const lastComment = leadingComments[leadingComments.length - 1];
      if (lastComment && lastComment.type === "Block" && lastComment.value.startsWith("*")) {
        return lastComment.value
          .split("\n")
          .map((l: string) => l.replace(/^\s*\*\s?/, "").trim())
          .filter((l: string) => l.length > 0)
          .join("\n");
      }
    }
    return undefined;
  }

  private getSignature(node: AstNode, source: string): string {
    const nodeSource = source.slice(node.start, node.end);
    const firstLine = nodeSource.split("\n")[0] ?? nodeSource.slice(0, 120);
    return firstLine.trim();
  }

  private getImports(source: string): string[] {
    const imports: string[] = [];
    try {
      const result = parseSync("temp.ts", source);
      const program = result.program as unknown as { body: AstNode[] };
      for (const node of program.body) {
        if (node.type === "ImportDeclaration" && node.source?.value) {
          imports.push(node.source.value);
        }
      }
    } catch {
      // Parse error - skip imports
    }
    return imports;
  }

  private extractTopLevelDeclarations(source: string, filePath: string): CodeChunk[] {
    const chunks: CodeChunk[] = [];
    let parseResult: ReturnType<typeof parseSync>;

    try {
      parseResult = parseSync(filePath, source);
    } catch {
      // If parsing fails, return the whole file as one chunk
      const id = `${filePath}:1:${source.split("\n").length}:${this.hashContent(source)}`;
      chunks.push({
        id,
        symbol: relative(this.options.rootDir, filePath),
        kind: filePath.endsWith(".vue") ? "component" : "other",
        file: filePath,
        workspace: this.getWorkspace(filePath),
        lines: [1, source.split("\n").length],
        signature: source.split("\n")[0]?.slice(0, 120) ?? "",
        imports: [],
        exports: [],
        content: source,
      });
      return chunks;
    }

    const program = (parseResult as unknown as { program: { body: unknown[] } }).program;
    const allImports = this.getImports(source);
    const body = program.body as AstNode[];

    for (const node of body) {
      const topLevelTypes = [
        "FunctionDeclaration",
        "ClassDeclaration",
        "TSInterfaceDeclaration",
        "TSTypeAliasDeclaration",
        "TSEnumDeclaration",
        "VariableDeclaration",
        "ExportNamedDeclaration",
        "ExportDefaultDeclaration",
      ];

      if (!topLevelTypes.includes(node.type)) continue;

      // Handle export wrappers
      if (node.type === "ExportNamedDeclaration" || node.type === "ExportDefaultDeclaration") {
        const inner = node.declaration as AstNode | undefined;
        if (!inner) continue;

        const startLine = this.byteToLine(source, inner.start);
        const endLine = this.byteToLine(source, inner.end);
        const content = source.slice(inner.start, inner.end);
        const symbol = this.getSymbolName(inner, source);
        const kind = this.detectKind(inner, filePath);

        const id = `${filePath}:${startLine}:${endLine}:${this.hashContent(content)}`;
        chunks.push({
          id,
          symbol: node.type === "ExportDefaultDeclaration" ? `default:${symbol}` : symbol,
          kind,
          file: filePath,
          workspace: this.getWorkspace(filePath),
          lines: [startLine, endLine],
          signature: this.getSignature(inner, source),
          docstring: this.getDocstring(inner, source),
          imports: allImports,
          exports: [symbol],
          content,
        });
        continue;
      }

      // Regular declarations
      const startLine = this.byteToLine(source, node.start);
      const endLine = this.byteToLine(source, node.end);
      const content = source.slice(node.start, node.end);
      const symbol = this.getSymbolName(node, source);
      const kind = this.detectKind(node, filePath);

      // Check if exported
      const isExport = source.slice(Math.max(0, node.start - 10), node.start).includes("export");

      const id = `${filePath}:${startLine}:${endLine}:${this.hashContent(content)}`;
      chunks.push({
        id,
        symbol,
        kind,
        file: filePath,
        workspace: this.getWorkspace(filePath),
        lines: [startLine, endLine],
        signature: this.getSignature(node, source),
        docstring: this.getDocstring(node, source),
        imports: allImports,
        exports: isExport ? [symbol] : [],
        content,
      });
    }

    if (chunks.length === 0) {
      const lines = source.split("\n").length;
      const id = `${filePath}:1:${lines}:${this.hashContent(source)}`;
      chunks.push({
        id,
        symbol: relative(this.options.rootDir, filePath),
        kind: filePath.endsWith(".vue") ? "component" : "other",
        file: filePath,
        workspace: this.getWorkspace(filePath),
        lines: [1, lines],
        signature: source.split("\n")[0]?.slice(0, 120) ?? "",
        imports: allImports,
        exports: [],
        content: source,
      });
    }

    return chunks;
  }

  async chunkFile(filePath: string): Promise<CodeChunk[]> {
    const fullPath = join(this.options.rootDir, filePath);
    let source: string;

    try {
      source = await readFile(fullPath, "utf-8");
    } catch {
      return [];
    }

    return this.extractTopLevelDeclarations(source, filePath);
  }

  async chunkAll(): Promise<CodeChunk[]> {
    const allChunks: CodeChunk[] = [];

    for (const pattern of this.options.includePatterns) {
      const glob = new Glob(pattern);
      const files = Array.from(
        glob.scanSync({
          cwd: this.options.rootDir,
          absolute: false,
          onlyFiles: true,
        }),
      );

      for (const file of files) {
        // Check exclude patterns
        let excluded = false;
        for (const exclude of this.options.excludePatterns) {
          if (exclude.includes("**/node_modules/**") && file.includes("node_modules"))
            excluded = true;
          if (exclude.includes("**/dist/**") && file.includes("/dist/")) excluded = true;
          if (exclude.includes("**/.turbo/**") && file.includes("/.turbo/")) excluded = true;
          if (exclude.includes("*.test.ts") && file.endsWith(".test.ts")) excluded = true;
          if (exclude.includes("*.spec.ts") && file.endsWith(".spec.ts")) excluded = true;
          if (exclude.includes("*.d.ts") && file.endsWith(".d.ts")) excluded = true;
          if (exclude.includes("migrations") && file.includes("migrations")) excluded = true;
          if (exclude.includes("seed-data") && file.includes("seed-data")) excluded = true;
        }
        if (excluded) continue;

        const chunks = await this.chunkFile(file);
        allChunks.push(...chunks);
      }
    }

    return allChunks;
  }
}
