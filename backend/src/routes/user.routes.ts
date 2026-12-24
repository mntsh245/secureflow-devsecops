import { Router } from "express";
import {
  changePasswordController,
  getMeController,
  listSessionsController,
  revokeSessionController,
  updateMeController,
} from "../controllers/user.controller";
import { requireAuth } from "../middleware/auth";
import { requireCsrf } from "../middleware/csrf";
import { validateRequest } from "../middleware/validate";
import {
  changePasswordSchema,
  sessionIdParamsSchema,
  updateProfileSchema,
} from "../validators/auth.validators";

export const userRouter = Router();

userRouter.use(requireAuth);

userRouter.get("/me", getMeController);

userRouter.patch(
  "/me",
  requireCsrf,
  validateRequest({ body: updateProfileSchema }),
  updateMeController,
);

userRouter.post(
  "/me/change-password",
  requireCsrf,
  validateRequest({ body: changePasswordSchema }),
  changePasswordController,
);

userRouter.get("/me/sessions", listSessionsController);

userRouter.delete(
  "/me/sessions/:id",
  requireCsrf,
  validateRequest({ params: sessionIdParamsSchema }),
  revokeSessionController,
);
