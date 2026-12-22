import type { RequestHandler } from "express";
import type { z } from "zod";
import { ApiError } from "./api-error";

export function validateRequest(
  schema: z.ZodType,
  source: "body" | "params",
): RequestHandler {
  return (request, _response, next) => {
    const result = schema.safeParse(request[source]);

    if (!result.success) {
      next(
        new ApiError(400, "Invalid request.", {
          details: result.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        }),
      );
      return;
    }

    Object.assign(request[source], result.data);
    next();
  };
}
