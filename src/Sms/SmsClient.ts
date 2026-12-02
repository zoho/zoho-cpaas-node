import { ChannelBaseModel } from "../Channels/ChannelBaseModel";
import type { ChannelClientProps, DeleteTemplatesProps, GetTemplatesProps, MessageIdProps, TemplateKeyProps } from "../Channels/types";
import { buildLogsQuery, checkIdempotencyKey, checkLogDates, checkMaxLength, checkNonEmptyList, checkTemplateReference, compactBody, type Check } from "../Channels/body";
import type { Body } from "../BaseModel/types";
import { requireAuth, requireParam } from "../utils/decorators";
import type {
    AddSmsTemplateProps,
    GetSmsLogsProps,
    SendBatchSmsProps,
    SendSmsProps,
    SmsRecipient,
    SmsResponse,
    UpdateSmsTemplateProps
} from "./types";
import { ValidationError } from "../Authentication";

const TEMPLATE_TYPE_SMS = 2;
const MAX_BATCH_RECIPIENTS = 2000;
const MAX_CLIENT_REFERENCE_LENGTH = 100;

function toRecipients (recipients: SmsRecipient[], withMergeInfo: boolean): Body[] {
    return recipients.map(({ mobileNo, mergeInfo }) =>
        compactBody({ mobile_no: mobileNo, merge_info: withMergeInfo ? mergeInfo : undefined }));
}

function checkRecipients (recipients: SmsRecipient[]): Check {
    return checkNonEmptyList(recipients, "'to'") ??
        (recipients.every(({ mobileNo }) => Boolean(mobileNo)) ? null : "Every recipient requires 'mobileNo'.");
}

function checkSend (senderKey: string, to: SmsRecipient[], templateKey?: string, templateAlias?: string): Check {
    return (senderKey ? null : "'senderKey' is required.") ??
        checkRecipients(to) ??
        checkTemplateReference(templateKey, templateAlias);
}

/**
 * SMS channel client. Available in the `IN` data center only.
 * Sending and logs require an API key; template APIs require OAuth.
 */
class SmsClient extends ChannelBaseModel {
    override basePath = "/sms";

    constructor (props: ChannelClientProps = {}) {
        super("sms", props);
    }

    /** Lists SMS templates. */
    @requireAuth("templates")
    getAllTemplates (props?: GetTemplatesProps): Promise<SmsResponse> {
        return this.listTemplates<SmsResponse>(props);
    }

    /** Fetches a specific SMS template. */
    @requireParam("templateKey")
    @requireAuth("templates")
    getTemplate (props: TemplateKeyProps): Promise<SmsResponse> {
        return this.fetchTemplate<SmsResponse>(props);
    }

    /** Creates an SMS template. New templates start as `unapproved`. */
    @requireAuth("templates")
    addTemplate (props: AddSmsTemplateProps): Promise<SmsResponse> {
        const { templateName, templateAlias, entityKey, content } = props;
        return this.sendRequest<SmsResponse>("templates", "POST", compactBody({
            template_name: templateName,
            template_alias: templateAlias,
            template_type: TEMPLATE_TYPE_SMS,
            entity_key: entityKey,
            content
        }), "/templates");
    }

    /** Updates an SMS template. */
    @requireParam("templateKey")
    @requireAuth("templates")
    updateTemplate (props: UpdateSmsTemplateProps): Promise<SmsResponse> {
        const { templateKey, templateName, templateAlias, entityKey, content } = props;
        return this.sendRequest<SmsResponse>("templates", "PUT", compactBody({
            template_name: templateName,
            template_alias: templateAlias,
            entity_key: entityKey,
            content
        }), `/templates/${encodeURIComponent(templateKey)}`);
    }

    /** Deletes one or more SMS templates. Resolves with no value (HTTP 204). */
    @requireParam("templateKeys")
    @requireAuth("templates")
    deleteTemplates (props: DeleteTemplatesProps): Promise<void> {
        return this.removeTemplates(props);
    }

    /** Sends an SMS using a template. Requires an API key. */
    @requireAuth("messaging")
    sendSms (props: SendSmsProps): Promise<SmsResponse> {
        const { senderKey, to, templateKey, templateAlias, mergeInfo, clientReference, idempotencyKey } = props;
        const error =
            checkSend(senderKey, to, templateKey, templateAlias) ||
            checkMaxLength(clientReference, MAX_CLIENT_REFERENCE_LENGTH, "clientReference") ||
            checkIdempotencyKey(idempotencyKey);
        if (error) {
            return Promise.reject(new ValidationError(error));
        }

        return this.sendRequest<SmsResponse>("messaging", "POST", compactBody({
            sender_key: senderKey,
            to: toRecipients(to, false),
            template_key: templateKey,
            template_alias: templateAlias,
            merge_info: mergeInfo,
            client_reference: clientReference,
            idempotency_key: idempotencyKey
        }), "");
    }

    /** Sends an SMS to 1 to 2000 recipients, each with its own merge values. Requires an API key. */
    @requireAuth("messaging")
    sendBatchSms (props: SendBatchSmsProps): Promise<SmsResponse> {
        const { senderKey, to, templateKey, templateAlias, idempotencyKey } = props;
        const error = checkSend(senderKey, to, templateKey, templateAlias) ||
            (to.length > MAX_BATCH_RECIPIENTS ? `A batch accepts at most ${MAX_BATCH_RECIPIENTS} recipients.` : null) ||
            checkIdempotencyKey(idempotencyKey);
        if (error) {
            return Promise.reject(new ValidationError(error));
        }

        return this.sendRequest<SmsResponse>("messaging", "POST", compactBody({
            sender_key: senderKey,
            to: toRecipients(to, true),
            template_key: templateKey,
            template_alias: templateAlias,
            idempotency_key: idempotencyKey
        }), "/batch");
    }

    /** Lists SMS logs. Requires an API key. */
    @requireAuth("messaging")
    getAllLogs (props?: GetSmsLogsProps): Promise<SmsResponse> {
        const { remoteIp, senderName, recipient, status } = props ?? {};
        const error = checkLogDates(props ?? {});
        if (error) {
            return Promise.reject(new ValidationError(error));
        }

        const query = buildLogsQuery(props ?? {}, {
            remote_ip: remoteIp,
            sender_name: senderName,
            recipient,
            status
        });
        return this.sendRequest<SmsResponse>("messaging", "GET", {}, `/logs${query}`);
    }

    /** Fetches a specific SMS log, including events, error message and content. Requires an API key. */
    @requireParam("messageId")
    @requireAuth("messaging")
    getLogDetails ({ messageId }: MessageIdProps): Promise<SmsResponse> {
        return this.sendRequest<SmsResponse>("messaging", "GET", {}, `/logs/${encodeURIComponent(messageId)}`);
    }
}

export { SmsClient };
