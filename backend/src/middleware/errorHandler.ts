import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { env } from "../config/env";
import { AppError } from "../utils/AppError";

interface ErrorResponseBody {
  error: {
    code: string;
    message: string;
    details?: Array<{ field: string; message: string }>;
  };
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof ZodError) {
    const body: ErrorResponseBody = {
      error: {
        code: "VALIDATION_ERROR",
        message: "Request validation failed",
        details: err.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      },
    };
    res.status(400).json(body);
    return;
  }

  if (err instanceof AppError) {
    const body: ErrorResponseBody = {
      error: {
        code: err.code,
        message: err.message,
      },
    };
    res.status(err.statusCode).json(body);
    return;
  }

  if (err instanceof SyntaxError && "body" in err) {
    const body: ErrorResponseBody = {
      error: {
        code: "INVALID_JSON",
        message: "Malformed JSON request body",
      },
    };
    res.status(400).json(body);
    return;
  }

  const message =
    err instanceof Error && !env.isProduction
      ? err.message
      : "An unexpected internal server error occurred";

  if (!env.isTest) {
    console.error("[SecureFlow API Error]", err);
  }

  const body: ErrorResponseBody = {
    error: {
      code: "INTERNAL_ERROR",
      message,
    },
  };
  res.status(500).json(body);
}
