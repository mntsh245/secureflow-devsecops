import { Router } from "express";
import { authRouter } from "./auth.routes";
import { healthRouter } from "./health.routes";
import { projectRouter } from "./project.routes";
import { repositoryRouter } from "./repository.routes";
import { teamRouter } from "./team.routes";
import { userRouter } from "./user.routes";
import { workspaceRouter } from "./workspace.routes";

export const apiRouter = Router();

apiRouter.use("/health", healthRouter);
apiRouter.use("/auth", authRouter);
apiRouter.use("/users", userRouter);
apiRouter.use("/workspaces", workspaceRouter);
apiRouter.use("/projects", projectRouter);
apiRouter.use("/repositories", repositoryRouter);
apiRouter.use("/team", teamRouter);
