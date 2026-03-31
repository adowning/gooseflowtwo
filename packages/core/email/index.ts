import { env } from "@cashflow/core/config/server.env";
import { Resend } from "resend";
import { logger } from "../utils/logger";

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  from?: string;
  replyTo?: string;
}

export interface EmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

let resend: Resend | null = null;

function getResend(): Resend {
  if (!resend) {
    const apiKey = env.RESEND_API_KEY;
    if (!apiKey) {
      throw new Error("RESEND_API_KEY not configured");
    }
    resend = new Resend(apiKey);
  }
  return resend;
}

export async function sendEmail(options: EmailOptions): Promise<EmailResult> {
  const apiKey = env.RESEND_API_KEY;
  if (!apiKey) {
    logger.warn("[Email] RESEND_API_KEY not configured - skipping email");
    return { success: false, error: "Email not configured" };
  }

  try {
    const fromEmail = options.from || env.SMTP_FROM_EMAIL;
    const fromName = env.SMTP_FROM_NAME;
    const from = fromName ? `${fromName} <${fromEmail}>` : fromEmail;

    const client = getResend();
    const { data, error } = await client.emails.send({
      from,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
      replyTo: options.replyTo,
    });

    if (error) {
      logger.error("[Email] Resend error:", error.message);
      return { success: false, error: error.message };
    }

    const messageId = data?.id;
    logger.info(`[Email] Sent successfully${messageId ? `: ${messageId}` : ""}`);
    return { success: true, messageId };
  } catch (error) {
    logger.error("[Email] Send error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export { generateCashAppReceipt } from "./templates/cashapp-receipt";
