import { rateLimit } from "express-rate-limit";
import { env } from "../config/env";

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip: () => env.isTest,
  message: {
    error: {
      code: "RATE_LIMITED",
      message: "Too many authentication requests. Please try again later.",
    },
  },
});

export const strictAuthRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip: () => env.isTest,
  message: {
    error: {
      code: "RATE_LIMITED",
      message: "Too many attempts. Please wait before trying again.",
    },
  },
});
