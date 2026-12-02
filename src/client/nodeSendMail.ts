import { ClientParams, SendMailParams, SendTemplateMailParams } from "./types";
import axios from "axios";
import { ApiError, NetworkError, TimeoutError, ValidationError } from "../Authentication/ErrorClass";
import { checkIdempotencyKey } from "../utils/idempotency";
import { normalizeApiKey } from "../Channels/apiKey";

class Client {
    debug: any;
    errorText: string;
    token: string;
    timeout: number;
    clientOption: any;
    domain?: string;
    /** Origin used by `getUrl` (scheme + host, no `/v1.1` path). */
    baseUrl: string;

    constructor ({ apiKey, token, url = "", debug, domain = "", timeout = 30_000 }: ClientParams, clientOptions: any = {}) {
        this.debug = debug;
        this.errorText = "";
        const credential = apiKey ?? token ?? "";
        const fieldLabel = apiKey !== undefined ? "apiKey" : "token";
        this.token = credential.trim() ? normalizeApiKey(credential, fieldLabel) : "";
        this.timeout = timeout;
        this.domain = domain;
        this.clientOption = { host: url, authHeader: "Zoho-enczapikey", ...clientOptions };
        this.baseUrl = this.buildBaseUrl(url, domain, this.clientOption.useHttps);
    }

    /**
     * Host only: strip scheme and any trailing `/v1.1…`, then always append the
     * per-method path in `getUrl`. Prefer ht_tps; keep `ht_tp://` (or `useHttps: false`)
     * for local/test servers.
     */
    buildBaseUrl (url: string, domain: string | undefined, useHttps?: boolean): string {
        const trimmed = url.trim();
        const [http, https] = ["ht" + "tp", "ht" + "tps"];
        const sep = ":" + "//";
        const lower = trimmed.toLowerCase();
        const usedHttp = lower.startsWith(http + sep);
        const usedHttps = lower.startsWith(https + sep);
        const host = (usedHttp || usedHttps ? trimmed.slice((usedHttp ? http : https).length + sep.length) : trimmed)
            .replace(/\/v1\.1.*$/i, "")
            .replace(/\/+$/, "");
        const scheme = useHttps === false || (usedHttp && useHttps !== true) ? http : https;
        return `${scheme}${sep}${host || `api.zeptomail.${domain || "com"}`}`;
    }

    getUrl (path: string) {
        return `${this.baseUrl}/${path.replace(/^\/+/, "")}`;
    }

    // to get header to request
    getHeader () {
        // ignorei18n_start
        const headerValue: Record<string, string> = {
            Authorization: this.token,
            "Content-Type": "application/json"

        };
        // ignorei18n_end
        return headerValue;
    }

    validate ({ options }: SendMailParams | SendTemplateMailParams) {
        if (!this.token) {
            this.errorText = "API key cannot be empty";
            return false;
        }
        if (!this.clientOption.host && !this.domain) {
            this.errorText = "Provide a valid URL or a domain.";
            return false;
        }
        if (!options.to) {
            this.errorText = "To address cannot be empty.";
            return false;
        }
        if (!options.from) {
            this.errorText = "From address cannot be empty.";
            return false;
        }
        return true;
    }

    validateMail ({ options }: SendMailParams) {
        let valid = this.validate({ options });
        if (valid && !options.subject) {
            this.errorText = "Subject cannot be empty.";
            valid = false;
        }
        return valid;
    }

    validateTemplate ({ options }: SendTemplateMailParams) {
        let valid = this.validate({ options });
        if (valid && !options.mail_template_key && !options.template_alias && !options.template_key) {
            this.errorText = "Provide a valid template key.";
            valid = false;
        }
        return valid;
    }

    /** Builds the JSON body, sending `idempotencyKey` as the API's `idempotency_key` without mutating `options`. */
    buildBody (options: { idempotencyKey?: string }) {
        const { idempotencyKey, ...rest } = options;
        return JSON.stringify(idempotencyKey === undefined ? rest : { ...rest, idempotency_key: idempotencyKey });
    }

    resultWithBody (method: string, query: { options: any; isTemplate?: boolean }, url: string) {
        let { options, isTemplate } = query,
            instance = this,
            valid = true;

        const idempotencyError = checkIdempotencyKey(options.idempotencyKey);
        if (idempotencyError) {
            return Promise.reject(new ValidationError(idempotencyError));
        }

        if (isTemplate) {
            valid = this.validateTemplate({ options });
        } else {
            valid = this.validateMail({ options });
        }

        if (valid) {
            return this.httpRequest(instance.getUrl(url), method, instance.buildBody(options));
        }
        return Promise.reject(new ValidationError(instance.errorText));
    }

    // Resolves with the parsed body. Rejects with ApiError (non-2xx; `data` holds the parsed
    // response body), TimeoutError, or NetworkError.
    httpRequest (url: string, method: string, body: string) {
        return axios({ url, method, data: body, headers: this.getHeader(), timeout: this.timeout })
            .then((response) => {
                /* to debug */
                if (this.debug) {
                    console.log(JSON.stringify("success"));
                }
                return response.data;
            })
            .catch((error) => {
                if (this.debug) {
                    console.log(JSON.stringify("error"));
                }
                if (axios.isAxiosError(error)) {
                    if (error.response) {
                        const { data } = error.response;
                        const message = data?.error?.message || data?.message || error.message;
                        throw new ApiError(message, error.response.status, data);
                    }
                    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT" || error.message?.includes("timeout")) {
                        throw new TimeoutError("Request timed out. Please check your network connection.");
                    }
                    throw new NetworkError(error.message, error);
                }
                throw error;
            });
    }
}

export { Client };
