import type { ErrorRequestHandler } from "express";
import mongoose from "mongoose";
import { ApiError } from "./api-error";

function hasErrorType(error: unknown, type: string): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "type" in error &&
    error.type === type
  );
}

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _request,
  response,
  _next,
) => {
  if (hasErrorType(error, "entity.parse.failed")) {
    response
      .status(400)
      .json({ error: { message: "Invalid JSON request body." } });
    return;
  }

  if (hasErrorType(error, "entity.too.large")) {
    response
      .status(413)
      .json({ error: { message: "Request body is too large." } });
    return;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  ) {
    response.status(409).json({
      error: { message: "A product with conflicting data already exists." },
    });
    return;
  }

  if (error instanceof ApiError) {
    response.status(error.statusCode).json({
      error: {
        message: error.message,
        ...error.payload,
      },
    });
    return;
  }

  if (
    error instanceof mongoose.Error.ValidationError ||
    error instanceof mongoose.Error.CastError
  ) {
    response.status(400).json({ error: { message: "Invalid product data." } });
    return;
  }

  console.error("Unhandled API error.", {
    errorType:
      error instanceof Error ? error.constructor.name : typeof error,
  });
  response.status(500).json({ error: { message: "Internal server error." } });
};
