import DOMPurify from "isomorphic-dompurify";

const MAX_MESSAGE_LENGTH = 500;

export function sanitizeMessage(content: string): string {
  if (!content || typeof content !== "string") {
    return "";
  }

  // Strip ALL HTML tags - plain text only
  const sanitized = DOMPurify.sanitize(content, {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
    KEEP_CONTENT: true,
  });

  // Trim whitespace and enforce max length
  return sanitized.trim().slice(0, MAX_MESSAGE_LENGTH);
}
