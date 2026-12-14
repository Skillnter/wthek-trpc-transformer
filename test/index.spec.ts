import {
  KitGeneralError,
  KitHttpError,
  KitHttpErrorConfig,
  NotFoundError,
  UnauthorizedError,
  problemDetailsFormatter,
} from "http-error-kit";
import * as v11 from "@trpc/server";
import { fetchRequestHandler as v11Fetch } from "@trpc/server/adapters/fetch";
import { getHTTPStatusCodeFromError } from "@trpc/server/http";
import * as v10 from "trpc-server-v10";
import { fetchRequestHandler as v10Fetch } from "trpc-server-v10/adapters/fetch";
import { TRPC_ERROR_CODES_BY_KEY as V11_JSON_RPC_CODES } from "@trpc/server/rpc";
import { TRPC_ERROR_CODES_BY_KEY as V10_JSON_RPC_CODES } from "trpc-server-v10/rpc";
import {
  HTTP_STATUS_TO_TRPC,
  KitTRPCTransformer,
  createKitErrorFormatter,
  TRPC_TO_HTTP_STATUS,
  TRPC_V11_TO_V10,
  fromTRPCError,
  httpStatusToTRPCCode,
  isTRPCErrorLike,
  toTRPCErrorShape,
  toTRPCV10Code,
  trpcCodeToHttpStatus,
} from "../src";
import type { TKitTRPCCode } from "../src";
import { TRPC_JSON_RPC_CODES } from "../src/constants";

type Thrower = () => unknown;

interface ICallResult {
  status: number;
  headers: Headers;
  message: string;
  code: string;
  jsonRpcCode: number;
  text: string;
  stack?: string;
}

async function read(res: Response): Promise<ICallResult> {
  const text = await res.text();
  const body = JSON.parse(text) as {
    error: {
      message: string;
      code: number;
      data: { code: string; stack?: string };
    };
  };
  return {
    status: res.status,
    headers: res.headers,
    message: body.error.message,
    code: body.error.data.code,
    jsonRpcCode: body.error.code,
    text,
    stack: body.error.data.stack,
  };
}

interface ICallOptions {
  handleUnknownErrors?: boolean;
  isDev?: boolean;
}

// The README recipe on tRPC v11: createKitErrorFormatter, headers via responseMeta.
async function callV11(
  thrower: Thrower,
  { handleUnknownErrors = false, isDev = false }: ICallOptions = {},
): Promise<ICallResult> {
  const t = v11.initTRPC.create({
    isDev,
    errorFormatter: createKitErrorFormatter({ handleUnknownErrors }),
  });
  const router = t.router({
    fail: t.procedure.query(() => {
      throw thrower();
    }),
    validated: t.procedure
      .input((value: unknown) => {
        throw new Error(`Invalid input: ${String(value)}`);
      })
      .query(() => "never"),
  });
  const path = thrower === VALIDATION ? "validated?input=%22x%22" : "fail";
  return read(
    await v11Fetch({
      endpoint: "/trpc",
      req: new Request(`http://localhost/trpc/${path}`),
      router,
      responseMeta({ errors }) {
        const kit = toTRPCErrorShape(errors[0]?.cause);
        return kit ? { headers: kit.headers } : {};
      },
    }),
  );
}

// A sentinel thrower: call the procedure whose input parser rejects the input.
const VALIDATION: Thrower = () => undefined;

// The same recipe on tRPC v10, with trpcVersion: 10.
async function callV10(
  thrower: Thrower,
  { handleUnknownErrors = false, isDev = false }: ICallOptions = {},
): Promise<ICallResult> {
  const t = v10.initTRPC.create({
    isDev,
    errorFormatter: createKitErrorFormatter({
      trpcVersion: 10,
      handleUnknownErrors,
    }),
  });
  const router = t.router({
    fail: t.procedure.query(() => {
      throw thrower();
    }),
  });
  return read(
    await v10Fetch({
      endpoint: "/trpc",
      req: new Request("http://localhost/trpc/fail"),
      router,
      createContext: () => ({}),
    }),
  );
}

// Building a TRPCError by hand on tRPC v10, which only compiles with trpcVersion: 10.
async function callV10TRPCError(thrower: Thrower): Promise<ICallResult> {
  const t = v10.initTRPC.create();
  const router = t.router({
    fail: t.procedure.query(() => {
      const error = thrower();
      const shape = toTRPCErrorShape(error, { trpcVersion: 10 });
      if (!shape) throw error;
      throw new v10.TRPCError({
        code: shape.code,
        message: shape.message,
        cause: error,
      });
    }),
  });
  return read(
    await v10Fetch({
      endpoint: "/trpc",
      req: new Request("http://localhost/trpc/fail"),
      router,
      createContext: () => ({}),
    }),
  );
}

describe("@wthek/trpc-transformer", () => {
  afterEach(() => {
    KitHttpErrorConfig.resetFormatter();
  });

  describe("code mapping", () => {
    it("maps HTTP statuses to tRPC codes, with the v11 codes and 410", () => {
      expect(httpStatusToTRPCCode(400)).toBe("BAD_REQUEST");
      expect(httpStatusToTRPCCode(402)).toBe("PAYMENT_REQUIRED");
      expect(httpStatusToTRPCCode(404)).toBe("NOT_FOUND");
      expect(httpStatusToTRPCCode(410)).toBe("NOT_FOUND");
      expect(httpStatusToTRPCCode(415)).toBe("UNSUPPORTED_MEDIA_TYPE");
      expect(httpStatusToTRPCCode(418)).toBe("BAD_REQUEST");
      expect(httpStatusToTRPCCode(422)).toBe("UNPROCESSABLE_CONTENT");
      expect(httpStatusToTRPCCode(428)).toBe("PRECONDITION_REQUIRED");
      expect(httpStatusToTRPCCode(503)).toBe("SERVICE_UNAVAILABLE");
      expect(httpStatusToTRPCCode(599)).toBe("INTERNAL_SERVER_ERROR");
      expect(httpStatusToTRPCCode(302)).toBe("INTERNAL_SERVER_ERROR");
      expect(HTTP_STATUS_TO_TRPC[404]).toBe("NOT_FOUND");
    });

    it("maps every tRPC code to the status tRPC v11 itself sends", () => {
      for (const [code, status] of Object.entries(TRPC_TO_HTTP_STATUS)) {
        expect(trpcCodeToHttpStatus(code)).toBe(status);
        expect(
          getHTTPStatusCodeFromError(
            new v11.TRPCError({ code: code as TKitTRPCCode }),
          ),
        ).toBe(status);
      }
      expect(trpcCodeToHttpStatus("UNKNOWN_CODE")).toBe(500);
      expect(trpcCodeToHttpStatus("__proto__")).toBe(500);
      expect(trpcCodeToHttpStatus("constructor")).toBe(500);
    });

    it("lists exactly the codes tRPC v11 has, and replaces the v11-only ones for v10", () => {
      const v11Codes = Object.keys(
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        require("@trpc/server/rpc").TRPC_ERROR_CODES_BY_KEY,
      ).sort();
      const v10Codes = Object.keys(
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        require("trpc-server-v10/rpc").TRPC_ERROR_CODES_BY_KEY,
      ).sort();
      expect(Object.keys(TRPC_TO_HTTP_STATUS).sort()).toEqual(v11Codes);
      expect(Object.keys(TRPC_V11_TO_V10).sort()).toEqual(
        v11Codes.filter((code) => !v10Codes.includes(code)),
      );
      for (const code of Object.keys(TRPC_TO_HTTP_STATUS) as TKitTRPCCode[]) {
        expect(v10Codes).toContain(toTRPCV10Code(code));
      }
      expect(toTRPCV10Code("SERVICE_UNAVAILABLE")).toBe(
        "INTERNAL_SERVER_ERROR",
      );
      expect(toTRPCV10Code("PRECONDITION_REQUIRED")).toBe(
        "PRECONDITION_FAILED",
      );
      expect(toTRPCV10Code("NOT_FOUND")).toBe("NOT_FOUND");
    });

    it("uses tRPC's own JSON-RPC numbers, on v11 and v10", () => {
      expect(TRPC_JSON_RPC_CODES).toEqual(V11_JSON_RPC_CODES);
      for (const [code, value] of Object.entries(V10_JSON_RPC_CODES)) {
        expect(TRPC_JSON_RPC_CODES[code as TKitTRPCCode]).toBe(value);
      }
    });

    it("recognises tRPC-like errors by their own code only", () => {
      expect(isTRPCErrorLike({ code: "NOT_FOUND", message: "x" })).toBe(true);
      expect(isTRPCErrorLike({ code: "__proto__", message: "x" })).toBe(false);
      expect(isTRPCErrorLike({ code: "toString", message: "x" })).toBe(false);
      expect(isTRPCErrorLike({ code: "NOT_FOUND", message: 1 })).toBe(false);
      expect(isTRPCErrorLike({ code: 404, message: "x" })).toBe(false);
      expect(isTRPCErrorLike(null)).toBe(false);
      expect(isTRPCErrorLike("NOT_FOUND")).toBe(false);
    });
  });

  describe("toTRPCErrorShape", () => {
    it("returns code, message, status, headers and body for a KitHttpError", () => {
      const shape = toTRPCErrorShape(
        new UnauthorizedError("Sign in first").setHeaders({
          "WWW-Authenticate": "Bearer",
        }),
      );
      expect(shape).toEqual({
        code: "UNAUTHORIZED",
        message: "Sign in first",
        httpStatus: 401,
        headers: { "WWW-Authenticate": "Bearer" },
        kitError: expect.objectContaining({ message: "Sign in first" }),
      });
    });

    it("handles a KitGeneralError", () => {
      const shape = toTRPCErrorShape(new KitGeneralError(409, "Taken"));
      expect(shape?.code).toBe("CONFLICT");
      expect(shape?.message).toBe("Taken");
      expect(shape?.httpStatus).toBe(409);
    });

    it("keeps the kit message and the Problem Details body", () => {
      KitHttpErrorConfig.configureFormatter(problemDetailsFormatter);
      const shape = toTRPCErrorShape(new NotFoundError("Post missing"));
      expect(shape?.message).toBe("Post missing");
      expect(shape?.kitError).toMatchObject({
        status: 404,
        detail: "Post missing",
      });
    });

    it("falls back to the status phrase, then to Error, for an empty message", () => {
      expect(toTRPCErrorShape(new KitHttpError(503, ""))?.message).toBe(
        "Service Unavailable",
      );
      expect(toTRPCErrorShape(new KitGeneralError(599, ""))?.message).toBe(
        "Error",
      );
    });

    it("uses an empty body when a custom formatter returns a non-object", () => {
      KitHttpErrorConfig.configureFormatter(() => "plain text");
      expect(toTRPCErrorShape(new NotFoundError("Gone"))?.kitError).toEqual({});
    });

    it("uses only v10 codes with trpcVersion: 10", () => {
      const error = new KitHttpError(503, "Down");
      expect(toTRPCErrorShape(error)?.code).toBe("SERVICE_UNAVAILABLE");
      expect(toTRPCErrorShape(error, { trpcVersion: 11 })?.code).toBe(
        "SERVICE_UNAVAILABLE",
      );
      const shape = toTRPCErrorShape(error, { trpcVersion: 10 });
      expect(shape?.code).toBe("INTERNAL_SERVER_ERROR");
      expect(shape?.httpStatus).toBe(503);
    });

    it("types code for v10's TRPCError only with trpcVersion: 10", () => {
      const shape = toTRPCErrorShape(new KitHttpError(503, "x"));
      const make = (): unknown =>
        // @ts-expect-error SERVICE_UNAVAILABLE is not a tRPC v10 code
        new v10.TRPCError({ code: shape!.code });
      expect(typeof make).toBe("function");
    });

    it("masks other errors with handleUnknownErrors", () => {
      expect(
        toTRPCErrorShape(new Error("SECRET db password"), {
          handleUnknownErrors: true,
        }),
      ).toEqual({
        code: "INTERNAL_SERVER_ERROR",
        message: "Internal Server Error",
        httpStatus: 500,
        headers: {},
        kitError: { statusCode: 500, message: "Internal Server Error" },
      });
      expect(
        toTRPCErrorShape("SECRET", { handleUnknownErrors: true }).message,
      ).toBe("Internal Server Error");
    });

    it("keeps a 4xx status with handleUnknownErrors, and its message only when exposed", () => {
      const exposed = Object.assign(new Error("No access"), {
        status: 403,
        expose: true,
        headers: { "Retry-After": "5" },
      });
      expect(
        toTRPCErrorShape(exposed, { handleUnknownErrors: true }),
      ).toMatchObject({
        code: "FORBIDDEN",
        message: "No access",
        httpStatus: 403,
        headers: { "Retry-After": "5" },
      });
      const hidden = Object.assign(new Error("SECRET"), { statusCode: 409 });
      expect(
        toTRPCErrorShape(hidden, { handleUnknownErrors: true }),
      ).toMatchObject({
        code: "CONFLICT",
        message: "Conflict",
        httpStatus: 409,
      });
    });

    it("uses v10 codes for masked errors with trpcVersion: 10", () => {
      const shape = toTRPCErrorShape(
        Object.assign(new Error("x"), { status: 415 }),
        { trpcVersion: 10, handleUnknownErrors: true },
      );
      const code: v10.TRPCError["code"] = shape.code;
      expect(code).toBe("BAD_REQUEST");
      expect(shape.httpStatus).toBe(415);
    });

    it("takes a masked error's message from the Problem Details body", () => {
      KitHttpErrorConfig.configureFormatter(problemDetailsFormatter);
      expect(
        toTRPCErrorShape(new Error("SECRET"), { handleUnknownErrors: true })
          .message,
      ).toBe("Internal Server Error");
    });

    it("falls back to the status phrase, then to Error, when the body has no message", () => {
      KitHttpErrorConfig.configureFormatter(() => ({ empty: "" }));
      expect(
        toTRPCErrorShape(new Error("SECRET"), { handleUnknownErrors: true })
          .message,
      ).toBe("Internal Server Error");
      expect(
        toTRPCErrorShape(Object.assign(new Error("SECRET"), { status: 499 }), {
          handleUnknownErrors: true,
        }).message,
      ).toBe("Error");
    });

    it("returns null for anything that is not a kit error", () => {
      expect(toTRPCErrorShape(new Error("x"))).toBeNull();
      expect(
        toTRPCErrorShape(Object.assign(new Error("x"), { status: 404 })),
      ).toBeNull();
      expect(toTRPCErrorShape(undefined)).toBeNull();
    });
  });

  describe("createKitErrorFormatter", () => {
    const shape = {
      code: -32603,
      message: "SECRET",
      data: { code: "INTERNAL_SERVER_ERROR", httpStatus: 500 },
    };

    it("leaves other errors unchanged by default", () => {
      const error = {
        code: "INTERNAL_SERVER_ERROR",
        message: "SECRET",
        cause: new Error("SECRET"),
      };
      expect(createKitErrorFormatter()({ shape, error })).toBe(shape);
    });

    it("converts a kit error and keeps the rest of the shape", () => {
      const formatted = createKitErrorFormatter()({
        shape: { ...shape, extra: 1 },
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: "Gone",
          cause: new NotFoundError("Gone"),
        },
      });
      expect(formatted).toEqual({
        code: -32004,
        message: "Gone",
        extra: 1,
        data: { code: "NOT_FOUND", httpStatus: 404 },
      });
    });
  });

  describe("on a tRPC v11 server", () => {
    it("sends the kit status, code and message through errorFormatter", async () => {
      const result = await callV11(() => new NotFoundError("User missing"));
      expect(result).toMatchObject({
        status: 404,
        code: "NOT_FOUND",
        message: "User missing",
      });
    });

    it("sends the v11 codes with their own statuses", async () => {
      for (const [status, code] of [
        [402, "PAYMENT_REQUIRED"],
        [410, "NOT_FOUND"],
        [415, "UNSUPPORTED_MEDIA_TYPE"],
        [428, "PRECONDITION_REQUIRED"],
        [503, "SERVICE_UNAVAILABLE"],
      ] as const) {
        const result = await callV11(() => new KitHttpError(status, "x"));
        expect(result.status).toBe(status);
        expect(result.code).toBe(code);
      }
    });

    it("sends the kit headers through responseMeta", async () => {
      const result = await callV11(() =>
        new UnauthorizedError("Sign in first").setHeaders({
          "WWW-Authenticate": "Bearer",
        }),
      );
      expect(result.status).toBe(401);
      expect(result.headers.get("www-authenticate")).toBe("Bearer");
    });

    it("sends tRPC's JSON-RPC code for the kit error's tRPC code", async () => {
      const result = await callV11(() => new NotFoundError("User missing"));
      expect(result.jsonRpcCode).toBe(V11_JSON_RPC_CODES.NOT_FOUND);
    });

    it("leaves other errors to tRPC, which sends their message, by default", async () => {
      const result = await callV11(() => new Error("boom"));
      expect(result.status).toBe(500);
      expect(result.code).toBe("INTERNAL_SERVER_ERROR");
      expect(result.message).toBe("boom");
    });

    it("masks other errors with handleUnknownErrors, stack included", async () => {
      for (const thrower of [
        () => new Error("SECRET db password=hunter2"),
        () => "SECRET thrown string",
        () => ({ secret: "SECRET object" }),
      ]) {
        const result = await callV11(thrower, {
          handleUnknownErrors: true,
          isDev: true,
        });
        expect(result).toMatchObject({
          status: 500,
          code: "INTERNAL_SERVER_ERROR",
          jsonRpcCode: V11_JSON_RPC_CODES.INTERNAL_SERVER_ERROR,
          message: "Internal Server Error",
        });
        expect(result.stack).toBeUndefined();
        expect(result.text).not.toMatch(/SECRET|hunter2/);
      }
    });

    it("keeps a kit error's stack in development, as tRPC does", async () => {
      const result = await callV11(() => new NotFoundError("User missing"), {
        handleUnknownErrors: true,
        isDev: true,
      });
      expect(result.stack).toMatch(/User missing/);
    });

    it("keeps an unknown error's 4xx status, and its message only when exposed", async () => {
      const exposed = await callV11(
        () =>
          Object.assign(new Error("No access"), { status: 403, expose: true }),
        { handleUnknownErrors: true },
      );
      expect(exposed).toMatchObject({
        status: 403,
        code: "FORBIDDEN",
        jsonRpcCode: V11_JSON_RPC_CODES.FORBIDDEN,
        message: "No access",
      });
      const hidden = await callV11(
        () => Object.assign(new Error("SECRET"), { status: 409 }),
        { handleUnknownErrors: true },
      );
      expect(hidden).toMatchObject({
        status: 409,
        code: "CONFLICT",
        message: "Conflict",
      });
    });

    it("leaves your own TRPCErrors and input validation errors as they are", async () => {
      const options = { handleUnknownErrors: true };
      const notFound = await callV11(
        () => new v11.TRPCError({ code: "NOT_FOUND", message: "No such post" }),
        options,
      );
      expect(notFound).toMatchObject({
        status: 404,
        code: "NOT_FOUND",
        message: "No such post",
      });
      const internal = await callV11(
        () =>
          new v11.TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Upstream is down",
            cause: new Error("SECRET"),
          }),
        options,
      );
      expect(internal.message).toBe("Upstream is down");
      const invalid = await callV11(VALIDATION, options);
      expect(invalid).toMatchObject({ status: 400, code: "BAD_REQUEST" });
    });

    it("masks a TRPCError whose message was copied from its cause", async () => {
      const result = await callV11(
        () =>
          new v11.TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            cause: new Error("SECRET db password"),
          }),
        { handleUnknownErrors: true },
      );
      expect(result.message).toBe("Internal Server Error");
    });
  });

  describe("on a tRPC v10 server", () => {
    it("keeps the exact status through errorFormatter, with a v10 code", async () => {
      const result = await callV10(() => new KitHttpError(503, "Down"));
      expect(result).toMatchObject({
        status: 503,
        code: "INTERNAL_SERVER_ERROR",
        message: "Down",
      });
      const notFound = await callV10(() => new NotFoundError("User missing"));
      expect(notFound).toMatchObject({ status: 404, code: "NOT_FOUND" });
    });

    it("masks other errors with handleUnknownErrors and sends v10's JSON-RPC codes", async () => {
      const masked = await callV10(() => new Error("SECRET db password"), {
        handleUnknownErrors: true,
        isDev: true,
      });
      expect(masked).toMatchObject({
        status: 500,
        code: "INTERNAL_SERVER_ERROR",
        jsonRpcCode: V10_JSON_RPC_CODES.INTERNAL_SERVER_ERROR,
        message: "Internal Server Error",
      });
      expect(masked.stack).toBeUndefined();
      expect(masked.text).not.toMatch(/SECRET/);
      const notFound = await callV10(() => new NotFoundError("User missing"));
      expect(notFound.jsonRpcCode).toBe(V10_JSON_RPC_CODES.NOT_FOUND);
    });

    it("builds a TRPCError that v10 understands", async () => {
      const unavailable = await callV10TRPCError(
        () => new KitHttpError(503, "Down"),
      );
      expect(unavailable).toMatchObject({
        status: 500,
        code: "INTERNAL_SERVER_ERROR",
        message: "Down",
      });
      const notFound = await callV10TRPCError(
        () => new NotFoundError("User missing"),
      );
      expect(notFound).toMatchObject({ status: 404, code: "NOT_FOUND" });
      const other = await callV10TRPCError(() => new Error("boom"));
      expect(other.status).toBe(500);
    });
  });

  describe("fromTRPCError", () => {
    it("returns a kit error cause as it is, KitGeneralError included", () => {
      const general = new KitGeneralError(404, "gone");
      expect(
        fromTRPCError(
          new v11.TRPCError({ code: "INTERNAL_SERVER_ERROR", cause: general }),
        ),
      ).toBe(general);

      const http = new KitHttpError(409, "taken");
      expect(
        fromTRPCError(new v10.TRPCError({ code: "CONFLICT", cause: http })),
      ).toBe(http);
    });

    it("converts a TRPCError by its code, on v10 and v11", () => {
      const fromV11 = fromTRPCError(
        new v11.TRPCError({ code: "PAYMENT_REQUIRED", message: "Pay first" }),
      );
      expect(fromV11).toBeInstanceOf(KitHttpError);
      expect(fromV11?.statusCode).toBe(402);
      expect(fromV11?.message).toBe("Pay first");
      expect(fromV11?.details).toEqual({ trpcCode: "PAYMENT_REQUIRED" });

      const fromV10 = fromTRPCError(
        new v10.TRPCError({ code: "NOT_FOUND", message: "Missing" }),
      );
      expect(fromV10?.statusCode).toBe(404);
    });

    it("returns null for anything else", () => {
      expect(fromTRPCError(new Error("x"))).toBeNull();
      expect(fromTRPCError({ code: "__proto__", message: "x" })).toBeNull();
      expect(fromTRPCError(null)).toBeNull();
    });
  });

  describe("KitTRPCTransformer", () => {
    it("throws the kit error for a tRPC error and rethrows anything else", () => {
      const general = new KitGeneralError(404, "gone");
      expect(() =>
        KitTRPCTransformer(
          new v11.TRPCError({ code: "INTERNAL_SERVER_ERROR", cause: general }),
        ),
      ).toThrow(general);
      const plain = new Error("Plain error");
      expect(() => KitTRPCTransformer(plain)).toThrow(plain);
    });
  });
});
