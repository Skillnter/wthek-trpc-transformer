import { isKitError, serializeKitError } from "http-error-kit";
import { getStatusDescription } from "http-response-status-code";
import type { TKitTRPCV10Code } from "../constants";
import type {
  IKitTRPCErrorShape,
  IKitTRPCErrorShapeOptions,
} from "../interfaces";
import { httpStatusToTRPCCode, toTRPCV10Code } from "../utils";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/**
 * Converts an `http-error-kit` error into the parts of a `TRPCError`: code, message,
 * HTTP status, headers and the serialized body. Use it in tRPC's `errorFormatter`, or
 * to build a `TRPCError` yourself.
 *
 * @param {unknown} error The thrown error.
 * @param {IKitTRPCErrorShapeOptions} [options] `trpcVersion: 10` for tRPC v10 codes.
 * @returns {IKitTRPCErrorShape | null} The shape, or `null` if `error` is not a kit error.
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
export function toTRPCErrorShape(
  error: unknown,
  options: IKitTRPCErrorShapeOptions & { trpcVersion: 10 },
): IKitTRPCErrorShape<TKitTRPCV10Code> | null;
export function toTRPCErrorShape(
  error: unknown,
  options?: IKitTRPCErrorShapeOptions,
): IKitTRPCErrorShape | null;
export function toTRPCErrorShape(
  error: unknown,
  options?: IKitTRPCErrorShapeOptions,
): IKitTRPCErrorShape<string> | null {
  if (!isKitError(error)) return null;

  const { status, headers, body } = serializeKitError(error, {
    handleUnknownErrors: true,
  });
  const kitError = isRecord(body) ? body : {};
  const code = httpStatusToTRPCCode(status);

  return {
    code: options?.trpcVersion === 10 ? toTRPCV10Code(code) : code,
    message: error.message || getStatusDescription(status) || "Error",
    httpStatus: status,
    headers,
    kitError,
  };
}
