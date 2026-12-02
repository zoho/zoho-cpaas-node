import { type AuthenticationClient } from "../Authentication/AuthenticationClient";

type Method = "GET" | "POST" | "PUT" | "DELETE";

/** A recursively serialisable JSON value – prevents passing non-serialisable data in request bodies. */
type JSONValue = string | number | boolean | null | JSONValue[] | { [key: string]: JSONValue };

type Body = Record<string, JSONValue>;

/**
 * Minimal interface for a pluggable HTTP transport.
 * Inject a custom adapter via `AuthClientPropType.httpAdapter` (e.g. for testing or edge runtimes).
 * The adapter must throw `ApiError` for HTTP errors and `NetworkError`/`TimeoutError` for network failures.
 */
interface HttpAdapterRequest {
    url: string;
    method: Method;
    headers: Record<string, string>;
    data: Body;
    timeout?: number;
}

interface HttpAdapterResponse<T = unknown> {
    data: T;
    status: number;
}

type HttpAdapter = (request: HttpAdapterRequest) => Promise<HttpAdapterResponse>;

/** Minimal structured logger compatible with console, pino, winston, etc. */
interface Logger {
    debug: (msg: string, meta?: unknown) => void;
    warn: (msg: string, meta?: unknown) => void;
    error: (msg: string, meta?: unknown) => void;
}

type AuthClientPropType = {
    authenticationClient?: AuthenticationClient;
    autoAuthenticate?: boolean;
    /** Optional structured logger for request/response diagnostics. */
    logger?: Logger;
    /** Optional HTTP transport override. Defaults to an axios-based adapter. */
    httpAdapter?: HttpAdapter;
    /** Optional per-request timeout in ms passed to the HTTP adapter. Defaults to 30000; `0` disables it. */
    timeout?: number;
};

type AuthenticateResult = {
    token: string;
    status: "success";
};

/**
 * @deprecated Use concrete response types returned by each client method instead.
 * Kept for backward compatibility with external consumers.
 */
type ResponseType = Promise<Record<string, string | Record<string, string | number>>>;

export type {
    Method,
    Body,
    JSONValue,
    HttpAdapterRequest,
    HttpAdapterResponse,
    HttpAdapter,
    Logger,
    AuthClientPropType,
    AuthenticateResult,
    ResponseType
};
