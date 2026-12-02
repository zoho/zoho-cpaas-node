import { ChannelBaseModel } from "../Channels/ChannelBaseModel";
import type { ChannelClientProps, DeleteTemplatesProps, GetTemplatesProps, MessageIdProps, TemplateKeyProps } from "../Channels/types";
import { buildLogsQuery, checkIdempotencyKey, checkLogDates, checkMaxLength, checkTemplateReference, compactBody } from "../Channels/body";
import { requireAuth, requireParam } from "../utils/decorators";
import type { AddWhatsAppTemplateProps, GetWhatsAppLogsProps, SendWhatsAppMessageProps, WhatsAppResponse } from "./types";
import { ValidationError } from "../Authentication";

const TEMPLATE_TYPE_WHATSAPP = 3;
const MAX_BUTTONS = 10;
const MAX_TAG_LENGTH = 100;
const MAX_CLIENT_REFERENCE_LENGTH = 100;

const MAX_HEADER_TEXT_LENGTH = 60;
const MAX_BODY_TEXT_LENGTH = 1024;
const MAX_FOOTER_TEXT_LENGTH = 60;

/**
 * WhatsApp channel client. Available in the `US`, `IN`, `EU`, `AU` and `JP` data centers.
 * Sending and logs require an API key; template APIs require OAuth.
 */
class WhatsAppClient extends ChannelBaseModel {
    override basePath = "/whatsapp";

    constructor (props: ChannelClientProps = {}) {
        super("whatsapp", props);
    }

    /** Lists WhatsApp templates. */
    @requireAuth("templates")
    getAllTemplates (props?: GetTemplatesProps): Promise<WhatsAppResponse> {
        return this.listTemplates<WhatsAppResponse>(props);
    }

    /** Fetches a specific WhatsApp template. */
    @requireParam("templateKey")
    @requireAuth("templates")
    getTemplate (props: TemplateKeyProps): Promise<WhatsAppResponse> {
        return this.fetchTemplate<WhatsAppResponse>(props);
    }

    /** Creates a WhatsApp template. New templates are `in-review` until approved by Meta. */
    @requireAuth("templates")
    addTemplate (props: AddWhatsAppTemplateProps): Promise<WhatsAppResponse> {
        const error =
            props.buttons && props.buttons.length > MAX_BUTTONS ? `A template accepts at most ${MAX_BUTTONS} buttons.` :
                checkMaxLength(props.headerText, MAX_HEADER_TEXT_LENGTH, "headerText") ||
                checkMaxLength(props.bodyText, MAX_BODY_TEXT_LENGTH, "bodyText") ||
                checkMaxLength(props.footerText, MAX_FOOTER_TEXT_LENGTH, "footerText");
        if (error) {
            return Promise.reject(new ValidationError(error));
        }

        return this.sendRequest<WhatsAppResponse>("templates", "POST", compactBody({
            template_name: props.templateName,
            template_type: TEMPLATE_TYPE_WHATSAPP,
            template_alias: props.templateAlias,
            entity_key: props.entityKey,
            waba_id: props.wabaId,
            associated_entity: props.associatedEntity,
            language_code: props.languageCode,
            category: props.category,
            header_type: props.headerType,
            header_text: props.headerText,
            body_text: props.bodyText,
            footer_text: props.footerText,
            attachment_key: props.attachmentKey,
            buttons: props.buttons,
            expire_time: props.expireTime
        }), "/templates");
    }

    /** Deletes one or more WhatsApp templates. Resolves with no value (HTTP 204). */
    @requireParam("templateKeys")
    @requireAuth("templates")
    deleteTemplates (props: DeleteTemplatesProps): Promise<void> {
        return this.removeTemplates(props);
    }

    /** Sends a WhatsApp message using an approved template. Requires an API key. */
    @requireAuth("messaging")
    sendMessage (props: SendWhatsAppMessageProps): Promise<WhatsAppResponse> {
        const { from, to, templateKey, templateAlias, mergeInfo, tag, clientReference, idempotencyKey } = props;
        const error =
            (!from || !to) ? "'from' and 'to' are required." :
                checkTemplateReference(templateKey, templateAlias) ||
                checkMaxLength(tag, MAX_TAG_LENGTH, "tag") ||
                checkMaxLength(clientReference, MAX_CLIENT_REFERENCE_LENGTH, "clientReference") ||
                checkIdempotencyKey(idempotencyKey);
        if (error) {
            return Promise.reject(new ValidationError(error));
        }

        return this.sendRequest<WhatsAppResponse>("messaging", "POST", compactBody({
            from,
            to,
            template_key: templateKey,
            template_alias: templateAlias,
            merge_info: mergeInfo,
            tag,
            client_reference: clientReference,
            idempotency_key: idempotencyKey
        }), "");
    }

    /** Lists WhatsApp message logs. Requires an API key. */
    @requireAuth("messaging")
    getAllLogs (props?: GetWhatsAppLogsProps): Promise<WhatsAppResponse> {
        const error = checkLogDates(props ?? {});
        if (error) {
            return Promise.reject(new ValidationError(error));
        }

        const query = buildLogsQuery(props ?? {}, {
            tag: props?.tag === undefined ? undefined : [props.tag].flat(),
            internal_user_id: props?.internalUserId,
            internal_org_id: props?.internalOrgId,
            remote_ip: props?.remoteIp,
            batch_stats: props?.batchStats,
            from: props?.from,
            recipient: props?.recipient,
            status: props?.status,
            bounce_category: props?.bounceCategory === undefined ? undefined : [props.bounceCategory].flat(),
            waba_id: props?.wabaId,
            channel_id: props?.channelId
        });
        return this.sendRequest<WhatsAppResponse>("messaging", "GET", {}, `/logs${query}`);
    }

    /** Fetches a specific WhatsApp log, including events, error message and content. Requires an API key. */
    @requireParam("messageId")
    @requireAuth("messaging")
    getLogDetails ({ messageId }: MessageIdProps): Promise<WhatsAppResponse> {
        return this.sendRequest<WhatsAppResponse>("messaging", "GET", {}, `/logs/${encodeURIComponent(messageId)}`);
    }
}

export { WhatsAppClient };
