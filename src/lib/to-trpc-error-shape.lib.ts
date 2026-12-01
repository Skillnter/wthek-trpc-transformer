import { isKitHttpError, isKitGeneralError } from "http-error-kit";
import {
  INTERNAL_SERVER_ERROR,
  getStatusDescription,
} from "http-response-status-code";
import type { IKitTRPCErrorShape } from "../interfaces";
import { httpStatusToTRPCCode } from "../utils";

/**
 * Converts a `KitHttpError` or `KitGeneralError` into a tRPC-compatible error shape
 * for constructing a `TRPCError` or customizing tRPC's `errorFormatter`.
 *
 * @param {unknown} error The thrown error.
 * @returns {IKitTRPCErrorShape | null} `{ code, message, httpStatus, kitError }`, or `null` if not a Kit error.
 *
 * @example
 * ```typescript
 * import { TRPCError } from "@trpc/server";
 * import { toTRPCErrorShape } from "@wthek/trpc-transformer";
 *
 * const shape = toTRPCErrorShape(error);
 * if (shape) {
 *   throw new TRPCError({ code: shape.code, message: shape.message, cause: error });
 * }
 * ```
 */
export function toTRPCErrorShape(error: unknown): IKitTRPCErrorShape | null {
  if (!isKitHttpError(error) && !isKitGeneralError(error)) {
    return null;
  }

  const httpStatus =
    (error.getInputs()?.statusCode as number | undefined) ??
    INTERNAL_SERVER_ERROR;
  const payload =
    typeof error.toJSON === "function"
      ? (error.toJSON() as Record<string, unknown>)
      : { message: error.message, statusCode: httpStatus };
  const message =
    (typeof payload.message === "string" && payload.message) ||
    (typeof payload.title === "string" && payload.title) ||
    error.message ||
    getStatusDescription(httpStatus);

  return {
    code: httpStatusToTRPCCode(httpStatus),
    message,
    httpStatus,
    kitError: payload,
  };
}

