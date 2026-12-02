import type { AuthClientPropType, JSONValue } from "../BaseModel/types";
import type { DataCenter } from "../Authentication/types";

type ChannelType = "sms" | "whatsapp" | "voice";

type ChannelClientProps = AuthClientPropType & {
    /**
     * Agent API key (Send Mail token). Accepts the raw key or the full `Zoho-enczapikey <key>` value.
     * Used for send, logs and voice numbers.
     * Template APIs do not accept API keys: pass `authenticationClient` (scope `Zeptomail.MailTemplates.*`, same data center) for them.
     */
    apiKey?: string;
    /** Region to call. Must be supported by the channel. Defaults to the channel default region. */
    dataCenter?: DataCenter;
    apiVersion?: string;
};

type TemplateStatus = "unapproved" | "in-review" | "approved" | "rejected" | "blocked";

type MergeInfo = Record<string, string>;

type GetTemplatesProps = {
    offset?: number;
    limit?: number;
    entityKey?: string;
    templateKey?: string;
    templateAlias?: string;
    templateName?: string;
    status?: TemplateStatus;
};

type TemplateKeyProps = {
    templateKey: string;
};

type DeleteTemplatesProps = {
    templateKeys: string[];
};

/** Filters shared by the SMS, WhatsApp and Voice log listing APIs. */
type BaseLogsProps = {
    offset?: number;
    /** Maximum is 50. */
    limit?: number;
    /** `Date`, timestamp, or a date string parsable by `Date`. */
    dateFrom?: Date | string | number;
    dateTo?: Date | string | number;
    clientReference?: string;
    templateKey?: string;
    templateAlias?: string;
    requestId?: string;
    messageId?: string;
};

type MessageIdProps = {
    messageId: string;
};

/**
 * Loosely typed envelope of the channel APIs. Fields that are not documented per endpoint
 * are left as `unknown` instead of being guessed.
 */
interface ChannelApiResponse<TData = unknown> {
    data?: TData;
    message?: string;
    request_id?: string;
    message_id?: string;
    status?: string;
    [key: string]: unknown;
}

type TemplateContent = Record<string, JSONValue>;

export type {
    ChannelType,
    ChannelClientProps,
    TemplateStatus,
    MergeInfo,
    GetTemplatesProps,
    TemplateKeyProps,
    DeleteTemplatesProps,
    BaseLogsProps,
    MessageIdProps,
    ChannelApiResponse,
    TemplateContent
};
