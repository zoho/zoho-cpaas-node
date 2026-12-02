import axios from "axios";
import type { ClientUrls, initialProps, DataCenter } from "./types";
import { AuthenticationError, NetworkError, TimeoutError } from "./ErrorClass";
import { DATA_CENTERS } from "./dataCenters";

class AuthenticationClient {
    #accessToken: string | undefined = undefined;
    #refreshToken: string = "";
    #clientId: string = "";
    #clientSecret: string = "";
    #timeout: number;
    #expiresTime: number | null;
    #dataCenter: DataCenter = "US";
    #bufferMs: number = 5 * 60 * 1000;
    #urls: ClientUrls = DATA_CENTERS.US;
    #fetchingToken: Promise<string | undefined> | undefined = undefined;
    #credentialsVersion: number = 0;
    apiVersion: string;

    get dataCenter (): DataCenter {
        return this.#dataCenter;
    }

    set dataCenter (value: DataCenter) {
        this.#dataCenter = value;
        this.#urls = DATA_CENTERS[value];
    }

    constructor (props: initialProps) {
        this.#clientId = props.clientId || "";
        this.#clientSecret = props.clientSecret || "";
        this.#refreshToken = props.refreshToken || "";
        this.#timeout = props.timeout ?? 30_000;
        this.dataCenter = props.dataCenter ?? "US";
        this.#expiresTime = null;
        this.apiVersion = props.apiVersion ?? "v1.1";
        if (props.bufferMs !== undefined) {
            this.#bufferMs = props.bufferMs;
        }
    }

    getTokenEndpoint (): string {
        return `${this.#urls.accountsUrl}/oauth/v2/token`;
    }

    getApiBaseUrl (): string {
        return `${this.#urls.apiBaseUrl}/${this.apiVersion}`;
    }

    isTokenValid (): boolean {
        if (!this.#accessToken || !this.#expiresTime) {
            return false;
        }
        return Date.now() < (this.#expiresTime - this.#bufferMs);
    }

    refreshAccessToken (): Promise<string | undefined> {
        if (this.#fetchingToken) {
            return this.#fetchingToken;
        }

        const credentialsVersion = this.#credentialsVersion;
        const tokenEndpoint = this.getTokenEndpoint();

        const params = new URLSearchParams({
            grant_type: "refresh_token",
            client_id: this.#clientId,
            client_secret: this.#clientSecret,
            refresh_token: this.#refreshToken
        });

        const fetchingToken: Promise<string | undefined> = axios.post(tokenEndpoint, params.toString(), {
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            timeout: this.#timeout
        })
            .then((response) => {
                if (credentialsVersion !== this.#credentialsVersion) {
                    return this.refreshAccessToken();
                }

                const { data } = response;

                if (data.error) {
                    throw new AuthenticationError(
                        `Token refresh failed: ${data.error}. Please verify your OAuth credentials.`
                    );
                }

                if (!data.access_token) {
                    throw new AuthenticationError(
                        "Token refresh failed: No access token in response. Please verify your OAuth credentials."
                    );
                }

                this.#accessToken = data.access_token as string;
                const expiresIn = ((data.expires_in as number | undefined) || 3600) * 1000;
                this.#expiresTime = Date.now() + expiresIn;

                return this.#accessToken;
            })
            .catch((error: unknown) => {
                if (error instanceof AuthenticationError) {
                    throw error;
                }
                if (axios.isAxiosError(error)) {
                    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT" || error.message.includes("timeout")) {
                        throw new TimeoutError("Request timed out. Please check your network connection.");
                    }
                    if (error.response) {
                        const { status, data } = error.response;
                        throw new AuthenticationError(
                            data ? JSON.stringify(data) : `Token refresh failed with status ${status}. Please verify your OAuth credentials.`
                        );
                    }
                }
                throw new NetworkError(
                    "Network error during token refresh. Please check your network connection.",
                    error
                );
            })
            .finally(() => {
                if (this.#fetchingToken === fetchingToken) {
                    this.#fetchingToken = undefined;
                }
            });

        this.#fetchingToken = fetchingToken;
        return fetchingToken;
    }

    getAccessToken (): string | undefined {
        if (this.isTokenValid()) {
            return this.#accessToken;
        }
        return undefined;
    }

    getRefreshToken (): string {
        return this.#refreshToken;
    }

    /**
     * Updates one or more OAuth credentials on this client instance.
     *
     * Changing `clientId`, `clientSecret`, `refreshToken`, or `dataCenter` automatically
     * invalidates the cached access token so the next request triggers a fresh token fetch
     * rather than reusing a token minted for the previous credentials.
     */
    updateCredentials (props: Partial<initialProps>): void {
        const credentialsChanged = props.clientId || props.clientSecret || props.refreshToken || props.dataCenter;
        if (credentialsChanged) {
            this.#accessToken = undefined;
            this.#expiresTime = null;
            this.#credentialsVersion++;
            this.#fetchingToken = undefined;
        }

        if (props.clientId) {
            this.#clientId = props.clientId;
        }
        if (props.clientSecret) {
            this.#clientSecret = props.clientSecret;
        }
        if (props.refreshToken) {
            this.#refreshToken = props.refreshToken;
        }
        if (props.dataCenter) {
            this.dataCenter = props.dataCenter;
        }
        if (props.timeout) {
            this.#timeout = props.timeout;
        }
    }
}

export { AuthenticationClient, type initialProps };
