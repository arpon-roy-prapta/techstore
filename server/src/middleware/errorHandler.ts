import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { Prisma } from "../generated/prisma/client.js";
import { AppError } from "../utils/AppError.js";

// Runs when no route matched the request.
export function notFound(req: Request, res: Response) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// Runs when any route throws an error (Express 5 also catches async errors).
// Known errors show a helpful message; unknown errors are logged on the
// server and the user only sees a generic, friendly message.
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  // Our own errors, e.g. new AppError(404, "Product not found")
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ message: err.message });
    return;
  }

  // Invalid input from Zod: { message, errors: { fieldName: "what is wrong" } }
  if (err instanceof ZodError) {
    const errors: Record<string, string> = {};
    for (const issue of err.issues) {
      const field = issue.path.join(".") || "form";
      errors[field] ??= issue.message; // keep the first message per field
    }
    res.status(400).json({ message: "Please fix the highlighted fields.", errors });
    return;
  }

  // Unique constraint failed (e.g. email already used)
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
    res.status(409).json({ message: "This value is already in use." });
    return;
  }

  // Broken JSON in the request body
  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json({ message: "Invalid JSON in request body." });
    return;
  }

  console.error("Unexpected error:", err);
  res.status(500).json({ message: "Something went wrong. Please try again later." });
}
