import type { BaseLogsProps, ChannelApiResponse, MergeInfo } from "../Channels/types";

type SmsLogStatus = "processed" | "process_failed" | "delivered" | "undelivered";

type SmsRecipient = {
    /** Recipient phone number in international format, e.g. `+919876543210`. */
    mobileNo: string;
    /** Per-recipient merge values. Used by batch sends. */
    mergeInfo?: MergeInfo;
};

type SendSmsProps = {
    /** Key of the SMS sender. */
    senderKey: string;
    to: SmsRecipient[];
    templateKey?: string;
    templateAlias?: string;
    mergeInfo?: MergeInfo;
    clientReference?: string;
    /** Optional. Max 100 characters. Used to safely retry requests without duplicate sends. */
    idempotencyKey?: string;
};

type SendBatchSmsProps = {
    senderKey: string;
    /** 1 to 2000 recipients, each with its own `mergeInfo`. */
    to: SmsRecipient[];
    templateKey?: string;
    templateAlias?: string;
    /** Optional. Max 100 characters. Used to safely retry requests without duplicate sends. */
    idempotencyKey?: string;
};

type AddSmsTemplateProps = {
    templateName: string;
    templateAlias: string;
    /** Key of the SMS sender that owns the template. */
    entityKey: string;
    content: string;
};

type UpdateSmsTemplateProps = {
    templateKey: string;
    templateName?: string;
    templateAlias?: string;
    entityKey?: string;
    content?: string;
};

type GetSmsLogsProps = BaseLogsProps & {
    remoteIp?: string;
    senderName?: string;
    recipient?: string;
    status?: SmsLogStatus;
};

type SmsResponse = ChannelApiResponse;

export type {
    SmsLogStatus,
    SmsRecipient,
    SendSmsProps,
    SendBatchSmsProps,
    AddSmsTemplateProps,
    UpdateSmsTemplateProps,
    GetSmsLogsProps,
    SmsResponse
};
