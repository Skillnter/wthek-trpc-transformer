import { KitHttpError, isKitError } from "http-error-kit";
import type { KitGeneralError } from "http-error-kit";
import { isTRPCErrorLike, trpcCodeToHttpStatus } from "../utils";

/**
 * Non-throwing converter from a `TRPCError`-like object to a kit error.
 * If `error.cause` is already a kit error (`KitHttpError` or `KitGeneralError`, for
 * example one thrown in a procedure), returns it directly.
 * Returns `null` if the input is not a recognized tRPC error.
 *
 * @param {unknown} error The error to convert.
 * @returns {KitHttpError | KitGeneralError | null} Equivalent kit error, or `null`.
 *
 * @example
 * ```typescript
 * import { fromTRPCError } from "@wthek/trpc-transformer";
 *
 * const kitError = fromTRPCError(trpcError);
 * if (kitError) {
 *   return kitError.toResponse();
 * }
 * ```
 */
export function fromTRPCError(
  error: unknown,
): KitHttpError | KitGeneralError | null {
  if (!isTRPCErrorLike(error)) {
    return null;
  }

  if (isKitError(error.cause)) {
    return error.cause;
  }

  const statusCode = trpcCodeToHttpStatus(error.code);
  return new KitHttpError(statusCode, error.message, {
    trpcCode: error.code,
  });
}

/**
 * Throwing converter: if `error` is a `TRPCError`-like object, throws a `KitHttpError`;
 * otherwise rethrows the original error unchanged.
 *
 * @param {unknown} error The error to transform and throw.
 * @throws {KitHttpError | KitGeneralError} When `error` is a recognized tRPC error.
 *
 * @example
 * ```typescript
 * import { KitTRPCTransformer } from "@wthek/trpc-transformer";
 *
 * try {
 *   await caller.getUser({ id: "1" });
 * } catch (err) {
 *   KitTRPCTransformer(err); // Throws KitHttpError
 * }
 * ```
 */
export function KitTRPCTransformer(error: unknown): never {
  const kitError = fromTRPCError(error);
  if (kitError) {
    throw kitError;
  }
  throw error;
}
