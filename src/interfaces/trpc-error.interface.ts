import type { TKitTRPCCode } from "../constants";

/**
 * Minimal structural tRPC error shape compatible with `@trpc/server`'s `TRPCError`.
 *
 * @example
 * ```typescript
 * import type { IKitTRPCErrorLike } from "@wthek/trpc-transformer";
 *
 * const err: IKitTRPCErrorLike = { code: "NOT_FOUND", message: "User not found" };
 * ```
 */
export interface IKitTRPCErrorLike {
  /** tRPC error code string. */
  code: TKitTRPCCode;
  /** Human-readable error message. */
  message: string;
  /** Optional underlying error cause. */
  cause?: unknown;
}

/**
 * Structured tRPC error shape returned by `toTRPCErrorShape`.
 *
 * @template TCode The tRPC codes `code` can hold (`TKitTRPCV10Code` with `trpcVersion: 10`).
 */
export interface IKitTRPCErrorShape<TCode extends string = TKitTRPCCode> {
  /** Mapped tRPC error code. */
  code: TCode;
  /** The kit error's message (or the status phrase when it is empty). */
  message: string;
  /** HTTP status of the kit error. Set it as `data.httpStatus` to keep the exact status. */
  httpStatus: number;
  /** Headers set on the kit error (`WWW-Authenticate`, `Retry-After`). */
  headers: Record<string, string>;
  /** Serialized `http-error-kit` body (your formatter's shape). */
  kitError: Record<string, unknown>;
}

/**
 * Options for `toTRPCErrorShape` and `createKitErrorFormatter`.
 *
 * @example
 * ```typescript
 * toTRPCErrorShape(error, { trpcVersion: 10 });
 * createKitErrorFormatter({ handleUnknownErrors: true });
 * ```
 */
export interface IKitTRPCErrorShapeOptions {
  /**
   * The tRPC major version you use. With `10`, codes that only tRPC v11 knows are
   * replaced by the nearest v10 code (`SERVICE_UNAVAILABLE` becomes
   * `INTERNAL_SERVER_ERROR`), and `code` is typed for v10's `TRPCError`.
   *
   * @default 11
   */
  trpcVersion?: 10 | 11;
  /**
   * Also convert errors that are not kit errors, so their text never reaches the
   * client. An error with a 4xx `status` or `statusCode` keeps that status, and its
   * message only when `expose` is `true`; anything else becomes
   * `INTERNAL_SERVER_ERROR` "Internal Server Error". Without it, `toTRPCErrorShape`
   * returns `null` for them and `createKitErrorFormatter` leaves them to tRPC,
   * which sends their message as it is.
   *
   * @default false
   */
  handleUnknownErrors?: boolean;
}

/**
 * The parts of tRPC's error shape that `createKitErrorFormatter` changes. tRPC's
 * `DefaultErrorShape`, on v10 and v11, has them.
 */
export interface IKitTRPCFormattableShape {
  /** The JSON-RPC error number. */
  code: number;
  /** The error message sent to the client. */
  message: string;
  /** tRPC's `data`: `code`, `httpStatus`, `path` and, in development, `stack`. */
  data: object;
}

/**
 * What tRPC passes to `errorFormatter`, as far as `createKitErrorFormatter` reads it.
 *
 * @template TShape The error shape tRPC built.
 */
export interface IKitTRPCErrorFormatterInput<
  TShape extends IKitTRPCFormattableShape,
> {
  /** The error shape tRPC built. */
  shape: TShape;
  /** The `TRPCError`; `cause` holds what the procedure threw. */
  error: { code: string; message: string; cause?: unknown };
}
