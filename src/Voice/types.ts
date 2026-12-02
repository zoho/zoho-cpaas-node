import type { BaseLogsProps, ChannelApiResponse, MergeInfo, TemplateContent } from "../Channels/types";

type VoiceLogStatus = "initiated" | "answered" | "call_rejected" | "call_unanswered" | "call_failed" | "process_failed" | "unknown";

type VoiceNumberStatus = "unapproved" | "approved" | "rejected" | "blocked";

type VoiceGender = "male" | "female";

type AddVoiceTemplateProps = {
    templateName: string;
    templateAlias: string;
    /** Key of the agent that owns the template. */
    entityKey: string;
    /** IVR flow definition (`start_node` and `nodes`). */
    content: TemplateContent;
};

type UpdateVoiceTemplateProps = {
    templateKey: string;
    templateName?: string;
    templateAlias?: string;
    entityKey?: string;
    content?: TemplateContent;
};

type PlaceCallProps = {
    /** Voice number from which the call is placed. */
    from: string;
    /** Recipient phone number in international format. */
    to: string;
    templateKey?: string;
    templateAlias?: string;
    /** Plain text to speak, up to 5000 characters. Use instead of a template. */
    messageContent?: string;
    agentKey?: string;
    mergeInfo?: MergeInfo;
    /** Defaults to the template language, else `en`. */
    language?: string;
    /** Defaults to `female`. */
    voiceGender?: VoiceGender;
    /** Optional. Max 100 characters. Used to safely retry requests without duplicate sends. */
    idempotencyKey?: string;
};

type GetVoiceLogsProps = BaseLogsProps & {
    /** Agent id (hex id as returned in the logs). */
    agentId?: string;
    from?: string;
    to?: string;
    status?: VoiceLogStatus;
};

type GetVoiceNumbersProps = {
    numberId?: string;
    agentId?: string;
    status?: VoiceNumberStatus;
    phoneNumber?: string;
};

type VoiceResponse = ChannelApiResponse;

export type {
    VoiceLogStatus,
    VoiceNumberStatus,
    VoiceGender,
    AddVoiceTemplateProps,
    UpdateVoiceTemplateProps,
    PlaceCallProps,
    GetVoiceLogsProps,
    GetVoiceNumbersProps,
    VoiceResponse
};
