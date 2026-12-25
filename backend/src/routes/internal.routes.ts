import { Router } from "express";
import {
  internalPipelineEventController,
  internalPipelineEventSchema,
} from "../controllers/github.controller";
import {
  ingestScanResultsController,
  internalScanResultsSchema,
} from "../controllers/internal.controller";
import { requireInternalAuth } from "../middleware/internalAuth";
import { validateRequest } from "../middleware/validate";

export const internalRouter = Router();

internalRouter.use(requireInternalAuth);

internalRouter.post(
  "/pipeline-events",
  validateRequest({ body: internalPipelineEventSchema }),
  internalPipelineEventController,
);

internalRouter.post(
  "/scan-results",
  validateRequest({ body: internalScanResultsSchema }),
  ingestScanResultsController,
);
