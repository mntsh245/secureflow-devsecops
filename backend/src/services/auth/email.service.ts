import { env } from "../../config/env";
import { AppError } from "../../utils/AppError";

export interface EmailDelivery {
  sendVerificationEmail(to: string, name: string, rawToken: string): Promise<void>;
  sendPasswordResetEmail(to: string, name: string, rawToken: string): Promise<void>;
}

/**
 * Local development email adapter.
 * Never logs raw tokens in production and never claims email delivery succeeded
 * in production without a real SMTP/SES provider configured.
 */
class DevelopmentEmailService implements EmailDelivery {
  async sendVerificationEmail(
    to: string,
    name: string,
    rawToken: string,
  ): Promise<void> {
    if (env.isProduction) {
      throw new AppError(
        "Email delivery provider is not configured for production",
        503,
        "EMAIL_NOT_CONFIGURED",
      );
    }

    if (env.isTest) {
      return;
    }

    const link = `${env.FRONTEND_URL}/verify-email?token=${encodeURIComponent(rawToken)}`;
    console.info(
      `[SecureFlow DEV EMAIL] Verify email for ${name} <${to}>: ${link}`,
    );
  }

  async sendPasswordResetEmail(
    to: string,
    name: string,
    rawToken: string,
  ): Promise<void> {
    if (env.isProduction) {
      throw new AppError(
        "Email delivery provider is not configured for production",
        503,
        "EMAIL_NOT_CONFIGURED",
      );
    }

    if (env.isTest) {
      return;
    }

    const link = `${env.FRONTEND_URL}/reset-password?token=${encodeURIComponent(rawToken)}`;
    console.info(
      `[SecureFlow DEV EMAIL] Password reset for ${name} <${to}>: ${link}`,
    );
  }
}

export const emailService: EmailDelivery = new DevelopmentEmailService();
