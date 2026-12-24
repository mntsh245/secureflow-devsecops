import { Router } from "express";
import {
  csrfController,
  forgotPasswordController,
  loginController,
  logoutAllController,
  logoutController,
  refreshController,
  registerController,
  resendVerificationController,
  resetPasswordController,
  verifyEmailController,
} from "../controllers/auth.controller";
import { requireAuth } from "../middleware/auth";
import { requireCsrf } from "../middleware/csrf";
import { authRateLimiter, strictAuthRateLimiter } from "../middleware/rateLimit";
import { validateRequest } from "../middleware/validate";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from "../validators/auth.validators";

export const authRouter = Router();

authRouter.use(authRateLimiter);

authRouter.get("/csrf", csrfController);

authRouter.post(
  "/register",
  strictAuthRateLimiter,
  requireCsrf,
  validateRequest({ body: registerSchema }),
  registerController,
);

authRouter.post(
  "/login",
  strictAuthRateLimiter,
  requireCsrf,
  validateRequest({ body: loginSchema }),
  loginController,
);

authRouter.post("/logout", requireCsrf, requireAuth, logoutController);

authRouter.post("/logout-all", requireCsrf, requireAuth, logoutAllController);

authRouter.post("/refresh", requireCsrf, requireAuth, refreshController);

authRouter.post(
  "/verify-email",
  strictAuthRateLimiter,
  requireCsrf,
  validateRequest({ body: verifyEmailSchema }),
  verifyEmailController,
);

authRouter.post(
  "/resend-verification",
  strictAuthRateLimiter,
  requireCsrf,
  requireAuth,
  resendVerificationController,
);

authRouter.post(
  "/forgot-password",
  strictAuthRateLimiter,
  requireCsrf,
  validateRequest({ body: forgotPasswordSchema }),
  forgotPasswordController,
);

authRouter.post(
  "/reset-password",
  strictAuthRateLimiter,
  requireCsrf,
  validateRequest({ body: resetPasswordSchema }),
  resetPasswordController,
);
