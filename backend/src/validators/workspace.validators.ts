import { z } from "zod";

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, "Slug must be at least 2 characters")
  .max(60, "Slug must be at most 60 characters")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug may only contain lowercase letters, numbers, and hyphens",
  );

export const uuidParamSchema = z.object({
  id: z.string().uuid("Invalid identifier"),
});

export const workspaceRoleSchema = z.enum(["ADMIN", "DEVELOPER", "VIEWER"]);
export const projectStatusSchema = z.enum(["ACTIVE", "ARCHIVED"]);
export const projectEnvironmentSchema = z.enum([
  "development",
  "staging",
  "production",
]);
export const repositoryVisibilitySchema = z.enum([
  "PUBLIC",
  "PRIVATE",
  "INTERNAL",
]);

export const createWorkspaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Workspace name must be at least 2 characters")
    .max(80, "Workspace name must be at most 80 characters"),
  slug: slugSchema.optional(),
});

export const updateWorkspaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Workspace name must be at least 2 characters")
    .max(80, "Workspace name must be at most 80 characters")
    .optional(),
  slug: slugSchema.optional(),
  securityPolicy: z
    .object({
      blockCritical: z.boolean().optional(),
      blockHigh: z.boolean().optional(),
      warnMedium: z.boolean().optional(),
      reportLow: z.boolean().optional(),
      blockSecrets: z.boolean().optional(),
      blockFailedTests: z.boolean().optional(),
    })
    .optional(),
});

export const createProjectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Project name must be at least 2 characters")
    .max(80, "Project name must be at most 80 characters"),
  description: z.string().trim().max(500).nullable().optional(),
  environment: projectEnvironmentSchema.default("development"),
  defaultBranch: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[A-Za-z0-9._/-]+$/, "Invalid branch name")
    .default("main"),
  repositoryId: z.string().uuid().nullable().optional(),
});

export const updateProjectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Project name must be at least 2 characters")
    .max(80, "Project name must be at most 80 characters")
    .optional(),
  description: z.string().trim().max(500).nullable().optional(),
  environment: projectEnvironmentSchema.optional(),
  defaultBranch: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[A-Za-z0-9._/-]+$/, "Invalid branch name")
    .optional(),
  repositoryId: z.string().uuid().nullable().optional(),
  status: projectStatusSchema.optional(),
});

export const listProjectsQuerySchema = z.object({
  workspaceId: z.string().uuid().optional(),
  search: z.string().trim().max(120).optional(),
  status: projectStatusSchema.optional(),
  environment: projectEnvironmentSchema.optional(),
});

const repoSegmentSchema = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .regex(/^[A-Za-z0-9_.-]+$/, "Invalid GitHub owner or repository name");

export const createRepositorySchema = z.object({
  owner: repoSegmentSchema,
  name: repoSegmentSchema,
  visibility: repositoryVisibilitySchema.default("PRIVATE"),
  defaultBranch: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[A-Za-z0-9._/-]+$/, "Invalid branch name")
    .default("main"),
  htmlUrl: z
    .string()
    .trim()
    .url("Must be a valid URL")
    .refine(
      (value) => value.startsWith("https://github.com/"),
      "Repository URL must start with https://github.com/",
    )
    .nullable()
    .optional(),
});

export const inviteMemberSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address")
    .max(254),
  role: workspaceRoleSchema.default("DEVELOPER"),
});

export const acceptInvitationSchema = z.object({
  token: z.string().trim().min(16, "Invitation token is invalid").max(256),
});

export const updateMemberRoleSchema = z.object({
  role: workspaceRoleSchema,
});
