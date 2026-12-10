import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(60),
  email: z.email("Enter a valid email").transform((v) => v.toLowerCase()),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

export const loginSchema = z.object({
  email: z.email("Enter a valid email").transform((v) => v.toLowerCase()),
  password: z.string().min(1, "Password is required"),
});

export const workspaceSchema = z.object({
  name: z.string().trim().min(2, "Workspace name is too short").max(50),
});

export const joinSchema = z.object({
  inviteCode: z.string().trim().min(6, "Enter a valid invite code"),
});

export const projectSchema = z.object({
  name: z.string().trim().min(2, "Project name is too short").max(60),
  description: z.string().trim().max(300).optional().default(""),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Pick a valid colour").optional(),
});

export const listSchema = z.object({
  name: z.string().trim().min(1, "List name is required").max(40),
});

export const cardSchema = z.object({
  title: z.string().trim().min(1, "Card title is required").max(140),
  listId: z.string().min(1),
});

export const cardUpdateSchema = z.object({
  title: z.string().trim().min(1).max(140).optional(),
  description: z.string().max(5000).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
  dueDate: z.string().datetime().nullable().optional(),
  assigneeId: z.string().nullable().optional(),
  archived: z.boolean().optional(),
  labelIds: z.array(z.string()).optional(),
});

export const moveCardSchema = z.object({
  toListId: z.string().min(1),
  toIndex: z.number().int().min(0),
});

export const commentSchema = z.object({
  body: z.string().trim().min(1, "Write something first").max(2000),
});

export const labelSchema = z.object({
  name: z.string().trim().min(1).max(30),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});
