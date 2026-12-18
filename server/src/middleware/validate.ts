// Validates req.body with a Zod schema before the controller runs.
// Invalid input throws a ZodError, which errorHandler turns into a 400
// response listing the problem for each field.
// On success req.body is replaced by the cleaned data (trimmed strings, etc.).
import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";

export function validateBody(schema: ZodType) {
  return (req: Request, _res: Response, next: NextFunction) => {
    req.body = schema.parse(req.body);
    next();
  };
}
