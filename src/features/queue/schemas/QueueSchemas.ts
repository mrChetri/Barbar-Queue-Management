import { z } from "zod";

export const joinQueueSchema = z.object({
  joinSlug: z.string().trim().min(1, "Invalid queue link."),
  name: z
    .string()
    .trim()
    .min(1, "Please enter your name.")
    .max(40, "Name must be 40 characters or fewer."),
});

export type JoinQueueInput = z.infer<typeof joinQueueSchema>;
