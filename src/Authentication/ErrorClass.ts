class SdkError extends Error {
    code: string;

    constructor (message: string, code = "SDK_ERROR") {
        super(message);
        this.name = "SdkError";
        this.code = code;
        Error.captureStackTrace(this, this.constructor);
    }
}

class AuthenticationError extends SdkError {
    constructor (message: string, code = "AUTHENTICATION_ERROR") {
        super(message, code);
        this.name = "AuthenticationError";
    }
}

/**
 * Axios errors carry the request `config` (Authorization header, OAuth form body with
 * client secret / refresh token) and the raw `request`. Reduce them to a plain summary so
 * credentials never reach logs, serialisers or error reporters.
 */
const sanitizeOriginalError = (error: unknown): unknown => {
    if (typeof error === "object" && error !== null && (error as { isAxiosError?: boolean }).isAxiosError === true) {
        const { name, message, code } = error as { name: string; message: string; code?: string };
        return { name, message, code };
    }
    return error;
};

class NetworkError extends SdkError {
    /** Cause of the failure. Axios errors are reduced to `{ name, message, code }`. */
    originalError: unknown;

    constructor (message: string, originalError: unknown = null) {
        super(message, "NETWORK_ERROR");
        this.name = "NetworkError";
        this.originalError = sanitizeOriginalError(originalError);
    }
}

class TimeoutError extends SdkError {
    constructor (message: string) {
        super(message, "TIMEOUT_ERROR");
        this.name = "TimeoutError";
    }
}

class ApiError extends SdkError {
    statusCode: number;
    data: unknown;

    constructor (message: string, statusCode: number, data?: unknown) {
        super(message, "API_ERROR");
        this.name = "ApiError";
        this.statusCode = statusCode;
        this.data = data;
    }
}

/**
 * Thrown when a required parameter is missing or fails a format check before the
 * request is dispatched (e.g. invalid email/domain in a suppression entry).
 */
class ValidationError extends SdkError {
    constructor (message: string) {
        super(message, "VALIDATION_ERROR");
        this.name = "ValidationError";
    }
}

export { SdkError, AuthenticationError, NetworkError, TimeoutError, ApiError, ValidationError };
