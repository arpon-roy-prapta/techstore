import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError.js";

// Runs when no route matched the request.
export function notFound(req: Request, res: Response) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// Runs when any route throws an error (Express 5 also catches async errors).
// Known errors (AppError) show their message; unknown errors are logged on
// the server and the user only sees a generic, friendly message.
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ message: err.message });
    return;
  }

  console.error("Unexpected error:", err);
  res.status(500).json({ message: "Something went wrong. Please try again later." });
}
