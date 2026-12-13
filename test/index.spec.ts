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
import {
  HTTP_STATUS_TO_TRPC,
  KitTRPCTransformer,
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

type Thrower = () => unknown;

interface ICallResult {
  status: number;
  headers: Headers;
  message: string;
  code: string;
}

async function read(res: Response): Promise<ICallResult> {
  const body = (await res.json()) as {
    error: { message: string; data: { code: string } };
  };
  return {
    status: res.status,
    headers: res.headers,
    message: body.error.message,
    code: body.error.data.code,
  };
}

// The errorFormatter recipe from the README, on tRPC v11.
async function callV11(thrower: Thrower): Promise<ICallResult> {
  const t = v11.initTRPC.create({
    errorFormatter({ shape, error }) {
      const kit = toTRPCErrorShape(error.cause);
      if (!kit) return shape;
      return {
        ...shape,
        message: kit.message,
        data: { ...shape.data, code: kit.code, httpStatus: kit.httpStatus },
      };
    },
  });
  const router = t.router({
    fail: t.procedure.query(() => {
      throw thrower();
    }),
  });
  return read(
    await v11Fetch({
      endpoint: "/trpc",
      req: new Request("http://localhost/trpc/fail"),
      router,
      responseMeta({ errors }) {
        const kit = toTRPCErrorShape(errors[0]?.cause);
        return kit ? { headers: kit.headers } : {};
      },
    }),
  );
}

// The same recipe on tRPC v10, with trpcVersion: 10.
async function callV10(thrower: Thrower): Promise<ICallResult> {
  const t = v10.initTRPC.create({
    errorFormatter({ shape, error }) {
      const kit = toTRPCErrorShape(error.cause, { trpcVersion: 10 });
      if (!kit) return shape;
      return {
        ...shape,
        message: kit.message,
        data: { ...shape.data, code: kit.code, httpStatus: kit.httpStatus },
      };
    },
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

    it("returns null for anything that is not a kit error", () => {
      expect(toTRPCErrorShape(new Error("x"))).toBeNull();
      expect(
        toTRPCErrorShape(Object.assign(new Error("x"), { status: 404 })),
      ).toBeNull();
      expect(toTRPCErrorShape(undefined)).toBeNull();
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

    it("leaves other errors to tRPC", async () => {
      const result = await callV11(() => new Error("boom"));
      expect(result.status).toBe(500);
      expect(result.code).toBe("INTERNAL_SERVER_ERROR");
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
