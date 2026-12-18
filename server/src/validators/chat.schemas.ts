import { z } from "zod";

// POST /api/chat/conversations/:id/messages
export const messageSchema = z.object({
  body: z
    .string("Write a message")
    .trim()
    .min(1, "Write a message")
    .max(2000, "Keep the message under 2,000 characters"),
});

// GET /api/chat/conversations/:id/messages?before=<ISO date>
export const messagesQuerySchema = z.object({
  before: z.iso.datetime().optional(),
});
