import { z } from "zod";

export const addWalkInSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(1, "Please enter a customer name.")
    .max(40, "Name must be 40 characters or fewer."),
  queueId: z.string().trim().min(1).optional(),
});

export const removeTicketSchema = z.object({
  ticketId: z.string().trim().min(1, "Invalid ticket identifier."),
});

export const toggleQueueOpenSchema = z.object({
  isOpen: z.boolean(),
  queueId: z.string().trim().min(1).optional(),
});

export const regenerateQrSchema = z
  .object({
    queueId: z.string().trim().min(1).optional(),
  })
  .optional();
