import { AuthenticationClient, type initialProps } from "../Authentication/AuthenticationClient";
import axios from "axios";
import type { Method, Body, AuthClientPropType, AuthenticateResult, HttpAdapter, HttpAdapterRequest, Logger } from "./types";
import { requireAuthenticationClient } from "../utils/decorators";
import { ApiError, NetworkError, TimeoutError } from "../Authentication/ErrorClass";

const DEFAULT_REQUEST_TIMEOUT_MS = 30_000;

/**
 * Default HTTP adapter backed by axios.
 * Converts axios errors into typed `ApiError`, `TimeoutError`, or `NetworkError` instances.
 */
const defaultHttpAdapter: HttpAdapter = (req: HttpAdapterRequest) => axios(req.url, {
    method: req.method,
    headers: req.headers,
    data: req.data,
    timeout: req.timeout
})
    .then((response) => ({ data: response.data as unknown, status: response.status }))
    .catch((error: unknown) => {
        if (axios.isAxiosError(error)) {
            if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT" || error.message?.includes("timeout")) {
                throw new TimeoutError("Request timed out. Please check your network connection.");
            }
            if (error.response) {
                const { status, data } = error.response;
                throw new ApiError(
                    data ? JSON.stringify(data) : `HTTP error ${status}`,
                    status,
                    data
                );
            }
        }
        throw new NetworkError(
            "Network error during request. Please check your network connection.",
            error
        );
    });

class BaseModel {
    protected authenticationClient: AuthenticationClient | null = null;
    protected autoAuthenticate: boolean = true;
    protected basePath: string = "";
    protected readonly logger: Logger | null;
    protected readonly requestTimeout: number;
    private readonly httpAdapter: HttpAdapter;

    constructor (props: AuthClientPropType = {}) {
        this.authenticationClient = props.authenticationClient ?? null;
        this.autoAuthenticate = props.autoAuthenticate ?? true;
        this.logger = props.logger ?? null;
        this.httpAdapter = props.httpAdapter ?? defaultHttpAdapter;
        this.requestTimeout = props.timeout ?? DEFAULT_REQUEST_TIMEOUT_MS;
    }

    setAuthenticationClient (authenticationClient: AuthenticationClient): void {
        this.authenticationClient = authenticationClient;
    }

    createAuthenticationClient (props: initialProps): AuthenticationClient {
        this.authenticationClient = new AuthenticationClient(props);
        return this.authenticationClient;
    }

    /**
     * Ensures a valid access token exists (refreshing if `autoAuthenticate` is enabled)
     * then delegates to `makeRequest`.
     */
    protected triggerRequest<T>(method: Method, body: Body, relativeUrl: string): Promise<T> {
        if (this.authenticationClient!.isTokenValid()) {
            return this.makeRequest<T>(method, body, relativeUrl);
        }
        if (this.autoAuthenticate) {
            return this.authenticationClient!.refreshAccessToken()
                .then((token) => this.makeRequest<T>(method, body, relativeUrl, `Zoho-oauthtoken ${token}`));
        }
        return Promise.reject(new Error(
            "Access token is not valid and autoAuthenticate is disabled. Please refresh the token manually or enable autoAuthenticate."
        ));
    }

    /**
     * Executes the HTTP call.
     *
     * @param authorization - Full `Authorization` header value. Defaults to the OAuth access token
     *                        of the attached `AuthenticationClient`.
     */
    protected makeRequest<T>(method: Method, body: Body, relativeUrl: string, authorization?: string): Promise<T> {
        const url = `${this.getClientEndpoint()}${relativeUrl}`;
        const headers: Record<string, string> = {
            "Content-Type": "application/json",
            Authorization: authorization ?? `Zoho-oauthtoken ${this.authenticationClient!.getAccessToken()}`
        };

        this.logger?.debug(`${method} ${url}`);

        return this.httpAdapter({ url, method, headers, data: body, timeout: this.requestTimeout })
            .then((response) => {
                this.logger?.debug(`${method} ${url} => ${response.status}`);
                return response.data as T;
            })
            .catch((error: unknown) => {
                this.logger?.error(`${method} ${url} failed`, error);
                throw error;
            });
    }

    getBaseUrl (): string {
        if (!this.authenticationClient) {
            throw new Error(
                "Authentication client is not set. Please set the authentication client for this instance before utilizing this method."
            );
        }
        return this.authenticationClient.getApiBaseUrl();
    }

    getClientEndpoint (): string {
        return `${this.getBaseUrl()}${this.basePath}`;
    }

    /**
     * Verifies (and optionally forces a refresh of) the current access token.
     *
     * @param force - When `true`, always fetches a fresh token from the OAuth endpoint.
     *                When `false` (default), resolves immediately if the cached token is still valid.
     */
    @requireAuthenticationClient
    authenticate ({ force = false }: { force?: boolean } = {}): Promise<AuthenticateResult> {
        if (!force) {
            if (!this.authenticationClient!.isTokenValid()) {
                return Promise.reject(new Error(
                    "Access token is not valid and force is not enabled. Please refresh the token manually or enable force."
                ));
            }
            return Promise.resolve({
                token: this.authenticationClient!.getAccessToken()!,
                status: "success" as const
            });
        }
        return this.authenticationClient!.refreshAccessToken()
            .then((token) => ({
                token: token!,
                status: "success" as const
            }));
    }
}

export { BaseModel, requireAuthenticationClient };
