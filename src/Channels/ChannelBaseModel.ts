import { BaseModel } from "../BaseModel/BaseModel";
import type { Body, Method } from "../BaseModel/types";
import type { AuthenticationClient } from "../Authentication/AuthenticationClient";
import { DATA_CENTERS } from "../Authentication/dataCenters";
import type { DataCenter } from "../Authentication/types";
import { AuthenticationError, ValidationError } from "../Authentication/ErrorClass";
import { normalizeApiKey } from "./apiKey";
import { CHANNEL_DATA_CENTERS, CHANNEL_DEFAULT_DATA_CENTER } from "./dataCenters";
import { buildTemplatesQuery } from "./templates";
import { missingAuthError, OPERATION_AUTH, type AuthMode, type OperationGroup } from "./body";
import type { ChannelApiResponse, ChannelClientProps, ChannelType, DeleteTemplatesProps, GetTemplatesProps, TemplateKeyProps } from "./types";

/**
 * Shared base of the SMS, WhatsApp and Voice clients.
 *
 * Authentication is decided per operation group by `OPERATION_AUTH` in `body.ts`:
 * - `messaging` (send, logs, voice numbers): agent API key (`Authorization: Zoho-enczapikey <key>`).
 * - `templates`: OAuth via the `AuthenticationClient`.
 */
abstract class ChannelBaseModel extends BaseModel {
    readonly channel: ChannelType;
    readonly dataCenter: DataCenter;
    readonly apiVersion: string;
    #authorization: string | null = null;

    protected constructor (channel: ChannelType, props: ChannelClientProps = {}) {
        super(props);
        this.channel = channel;
        this.apiVersion = props.apiVersion ?? "v1.1";

        const oauthDataCenter = props.authenticationClient?.dataCenter;
        if (props.dataCenter && oauthDataCenter && props.dataCenter !== oauthDataCenter) {
            throw new ValidationError(
                `'dataCenter' (${props.dataCenter}) does not match the authentication client's data center (${oauthDataCenter}).`
            );
        }

        this.dataCenter = props.dataCenter ?? oauthDataCenter ?? CHANNEL_DEFAULT_DATA_CENTER[channel];
        ChannelBaseModel.assertSupportedDataCenter(channel, this.dataCenter);

        if (props.apiKey !== undefined) {
            this.setApiKey(props.apiKey);
        }
    }

    private static assertSupportedDataCenter (channel: ChannelType, dataCenter: DataCenter): void {
        const supported = CHANNEL_DATA_CENTERS[channel];
        if (!supported.includes(dataCenter)) {
            throw new ValidationError(
                `${channel.toUpperCase()} is not available in the ${dataCenter} data center. Supported data centers: ${supported.join(", ")}.`
            );
        }
    }

    /** Replaces the API key used by this client. */
    setApiKey (apiKey: string): void {
        this.#authorization = normalizeApiKey(apiKey);
    }

    override setAuthenticationClient (authenticationClient: AuthenticationClient): void {
        if (authenticationClient.dataCenter !== this.dataCenter) {
            throw new ValidationError(
                `The authentication client's data center (${authenticationClient.dataCenter}) does not match this client's data center (${this.dataCenter}).`
            );
        }
        super.setAuthenticationClient(authenticationClient);
    }

    override getBaseUrl (): string {
        return `${DATA_CENTERS[this.dataCenter].apiBaseUrl}/${this.apiVersion}`;
    }

    /** The first credential allowed for `group` (see `OPERATION_AUTH`) that this client has, or `null`. */
    private resolveAuthMode (group: OperationGroup): AuthMode | null {
        return OPERATION_AUTH[group].find((mode) =>
            (mode === "apiKey" ? this.#authorization !== null : this.authenticationClient !== null)) ?? null;
    }

    /**
     * Returns the error to reject with when this client has no credential allowed for `group`, else `null`.
     * Used by the `requireAuth` decorator so calls fail before any request is built.
     */
    getAuthError (group: OperationGroup, operation: string): AuthenticationError | null {
        return this.resolveAuthMode(group) === null ? missingAuthError(group, operation) : null;
    }

    /** Sends a request with the credential the auth policy allows for `group`. */
    protected sendRequest<T> (group: OperationGroup, method: Method, body: Body, relativeUrl: string): Promise<T> {
        const mode = this.resolveAuthMode(group);
        if (mode === "apiKey") {
            return this.makeRequest<T>(method, body, relativeUrl, this.#authorization!);
        }
        if (mode === "oauth") {
            return this.triggerRequest<T>(method, body, relativeUrl);
        }
        return Promise.reject(missingAuthError(group, "This operation"));
    }

    protected listTemplates<T extends ChannelApiResponse> (props?: GetTemplatesProps): Promise<T> {
        return this.sendRequest<T>("templates", "GET", {}, `/templates${buildTemplatesQuery(props)}`);
    }

    protected fetchTemplate<T extends ChannelApiResponse> ({ templateKey }: TemplateKeyProps): Promise<T> {
        return this.sendRequest<T>("templates", "GET", {}, `/templates/${encodeURIComponent(templateKey)}`);
    }

    protected removeTemplates ({ templateKeys }: DeleteTemplatesProps): Promise<void> {
        if (!Array.isArray(templateKeys) || templateKeys.length === 0 || templateKeys.some((key) => !key)) {
            return Promise.reject(new ValidationError("'templateKeys' must contain at least one non-empty template key."));
        }
        return this.sendRequest<void>("templates", "DELETE", { template_keys: templateKeys }, "/templates");
    }
}

export { ChannelBaseModel };
