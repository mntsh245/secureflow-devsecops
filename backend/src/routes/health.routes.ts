import { Router } from "express";
import { z } from "zod";
import { healthController } from "../controllers/health.controller";
import { validateRequest } from "../middleware/validate";

const healthQuerySchema = z.object({}).strict();

export const healthRouter = Router();

healthRouter.get("/", validateRequest({ query: healthQuerySchema }), healthController);
