import { z } from "zod";
import { bdPhone, email, password, personName } from "./common.js";

export const registerSchema = z.object({
  name: personName,
  email,
  password,
  phone: bdPhone.optional().or(z.literal("").transform(() => undefined)),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
