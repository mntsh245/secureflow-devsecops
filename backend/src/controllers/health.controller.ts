import type { Request, Response } from "express";
import { getHealthStatus } from "../services/health.service";
import { asyncHandler } from "../utils/asyncHandler";

export const healthController = asyncHandler(
  async (_req: Request, res: Response): Promise<void> => {
    const health = await getHealthStatus();
    const statusCode = health.database === "connected" ? 200 : 503;
    res.status(statusCode).json(health);
  },
);
