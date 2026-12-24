import type { Request, Response } from "express";
import {
  connectRepository,
  disconnectRepository,
  getRepositoryById,
  listRepositories,
} from "../services/workspace/repository.service";
import { asyncHandler } from "../utils/asyncHandler";

export const listRepositoriesController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const repositories = await listRepositories(req.workspace!.id);
    res.status(200).json({ repositories });
  },
);

export const connectRepositoryController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const repository = await connectRepository(
      req.workspace!.id,
      req.user!.id,
      req.body,
    );
    res.status(201).json({ repository });
  },
);

export const getRepositoryController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const repository = await getRepositoryById(
      req.workspace!.id,
      req.params.id,
    );
    res.status(200).json({ repository });
  },
);

export const disconnectRepositoryController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    await disconnectRepository(req.workspace!.id, req.params.id);
    res.status(200).json({ message: "Repository disconnected" });
  },
);
