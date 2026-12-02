import type { BaseLogsProps, ChannelApiResponse, MergeInfo } from "../Channels/types";

type WhatsAppLogStatus = "processed" | "sent to meta" | "process_failed" | "delivered" | "undelivered" | "read";

type WhatsAppTemplateCategory = "utility" | "authentication" | "marketing";

type WhatsAppHeaderType = "TEXT" | "IMAGE" | "DOCUMENT" | "VIDEO";

type WhatsAppButton =
    | { url_button: { button_text: string; button_value: string } } |
    { copy_code_button: { button_text: string; button_value: string } } |
    { phone_number_button: { button_text: string; button_value: string } };

type AddWhatsAppTemplateProps = {
    templateName: string;
    templateAlias: string;
    /** Language code, e.g. `en` or `en_US`. */
    languageCode: string;
    category: WhatsAppTemplateCategory;
    /** WhatsApp Business Account id the template belongs to. */
    entityKey?: string;
    wabaId?: string;
    associatedEntity?: string;
    headerType?: WhatsAppHeaderType;
    /** Max 60 characters. */
    headerText?: string;
    /** Max 1024 characters. */
    bodyText: string;
    /** Max 60 characters. */
    footerText?: string;
    attachmentKey?: string;
    /** Up to 10 buttons. */
    buttons?: WhatsAppButton[];
    /** 1 to 90. Applies to authentication templates. */
    expireTime?: number;
};

type SendWhatsAppMessageProps = {
    /** Your WhatsApp business number. */
    from: string;
    /** Recipient phone number in international format. */
    to: string;
    templateKey?: string;
    templateAlias?: string;
    mergeInfo?: MergeInfo;
    /** Max 100 characters. */
    tag?: string;
    /** Max 100 characters. */
    clientReference?: string;
    /** Optional. Max 100 characters. Used to safely retry requests without duplicate sends. */
    idempotencyKey?: string;
};

type GetWhatsAppLogsProps = BaseLogsProps & {
    /** Filter by tag. Pass several values to repeat the filter. */
    tag?: string | string[];
    internalUserId?: string;
    internalOrgId?: string;
    remoteIp?: string;
    /** Include batch counters. */
    batchStats?: boolean;
    from?: string;
    recipient?: string;
    status?: WhatsAppLogStatus;
    /** Integer bounce category. Pass several values to repeat the filter. */
    bounceCategory?: number | number[];
    wabaId?: string;
    channelId?: string;
};

type WhatsAppResponse = ChannelApiResponse;

export type {
    WhatsAppLogStatus,
    WhatsAppTemplateCategory,
    WhatsAppHeaderType,
    WhatsAppButton,
    AddWhatsAppTemplateProps,
    SendWhatsAppMessageProps,
    GetWhatsAppLogsProps,
    WhatsAppResponse
};
