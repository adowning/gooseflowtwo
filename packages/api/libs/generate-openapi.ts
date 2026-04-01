import { appRouter } from '@cashflow/api';
import { OpenAPIGenerator } from '@orpc/openapi';
import { ZodToJsonSchemaConverter } from '@orpc/zod/zod4';
import { writeFileSync } from 'fs';
import { join } from 'path';

const generator = new OpenAPIGenerator({
	schemaConverters: [new ZodToJsonSchemaConverter()],
});

const spec = await generator.generate(appRouter, {
	info: {
		title: 'Cashflow API',
		version: '1.0.0',
	},
});

const outputPath = join(import.meta.dir, '../../../scripts/openapi-spec.json');
writeFileSync(outputPath, JSON.stringify(spec, null, 2));
