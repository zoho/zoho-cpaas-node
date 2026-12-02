import { ChannelBaseModel } from "../Channels/ChannelBaseModel";
import type { ChannelClientProps, DeleteTemplatesProps, GetTemplatesProps, MessageIdProps, TemplateKeyProps } from "../Channels/types";
import { buildLogsQuery, checkIdempotencyKey, checkLogDates, checkMaxLength, compactBody, firstError } from "../Channels/body";
import { buildQueryString } from "../utils/queryBuilder";
import { requireAuth, requireParam } from "../utils/decorators";
import type {
    AddVoiceTemplateProps,
    GetVoiceLogsProps,
    GetVoiceNumbersProps,
    PlaceCallProps,
    UpdateVoiceTemplateProps,
    VoiceResponse
} from "./types";
import { ValidationError } from "../Authentication";

const TEMPLATE_TYPE_VOICE = 5;
const MAX_MESSAGE_CONTENT_LENGTH = 5000;

/**
 * Voice channel client. Available in the `US`, `IN`, `EU` and `AU` data centers.
 * Calls, logs and numbers require an API key; template APIs require OAuth.
 */
class VoiceClient extends ChannelBaseModel {
    override basePath = "/voice";

    constructor (props: ChannelClientProps = {}) {
        super("voice", props);
    }

    /** Lists voice templates. */
    @requireAuth("templates")
    getAllTemplates (props?: GetTemplatesProps): Promise<VoiceResponse> {
        return this.listTemplates<VoiceResponse>(props);
    }

    /** Fetches a specific voice template. */
    @requireParam("templateKey")
    @requireAuth("templates")
    getTemplate (props: TemplateKeyProps): Promise<VoiceResponse> {
        return this.fetchTemplate<VoiceResponse>(props);
    }

    /** Creates a voice template. Voice templates are approved immediately. */
    @requireAuth("templates")
    addTemplate (props: AddVoiceTemplateProps): Promise<VoiceResponse> {
        const { templateName, templateAlias, entityKey, content } = props;
        return this.sendRequest<VoiceResponse>("templates", "POST", compactBody({
            template_name: templateName,
            template_alias: templateAlias,
            template_type: TEMPLATE_TYPE_VOICE,
            entity_key: entityKey,
            content
        }), "/templates");
    }

    /** Updates a voice template. */
    @requireParam("templateKey")
    @requireAuth("templates")
    updateTemplate (props: UpdateVoiceTemplateProps): Promise<VoiceResponse> {
        const { templateKey, templateName, templateAlias, entityKey, content } = props;
        return this.sendRequest<VoiceResponse>("templates", "PUT", compactBody({
            template_name: templateName,
            template_alias: templateAlias,
            entity_key: entityKey,
            content
        }), `/templates/${encodeURIComponent(templateKey)}`);
    }

    /** Deletes one or more voice templates. Resolves with no value (HTTP 204). */
    @requireParam("templateKeys")
    @requireAuth("templates")
    deleteTemplates (props: DeleteTemplatesProps): Promise<void> {
        return this.removeTemplates(props);
    }

    /** Places a call from a template or from plain text. Requires an API key. */
    @requireAuth("messaging")
    placeCall (props: PlaceCallProps): Promise<VoiceResponse> {
        const { from, to, templateKey, templateAlias, messageContent, agentKey, mergeInfo, language, voiceGender, idempotencyKey } = props;
        const error = firstError(
            from && to ? null : "'from' and 'to' are required.",
            templateKey || templateAlias || messageContent ? null : "Provide 'templateKey', 'templateAlias' or 'messageContent'.",
            checkMaxLength(messageContent, MAX_MESSAGE_CONTENT_LENGTH, "messageContent"),
            checkIdempotencyKey(idempotencyKey)
        );
        if (error) {
            return Promise.reject(error);
        }

        return this.sendRequest<VoiceResponse>("messaging", "POST", compactBody({
            from,
            to,
            template_key: templateKey,
            template_alias: templateAlias,
            message_content: messageContent,
            agent_key: agentKey,
            merge_info: mergeInfo,
            language,
            voice_gender: voiceGender,
            idempotency_key: idempotencyKey
        }), "");
    }

    /** Lists voice call logs. Requires an API key. */
    @requireAuth("messaging")
    getAllCallLogs (props?: GetVoiceLogsProps): Promise<VoiceResponse> {
        const error = checkLogDates(props ?? {});
        if (error) {
            return Promise.reject(new ValidationError(error));
        }

        const query = buildLogsQuery(props ?? {}, {
            agent_id: props?.agentId,
            from: props?.from,
            to: props?.to,
            status: props?.status
        });
        return this.sendRequest<VoiceResponse>("messaging", "GET", {}, `/logs${query}`);
    }

    /** Fetches a specific call log, including the call timeline and IVR flow. Requires an API key. */
    @requireParam("messageId")
    @requireAuth("messaging")
    getCallDetails ({ messageId }: MessageIdProps): Promise<VoiceResponse> {
        return this.sendRequest<VoiceResponse>("messaging", "GET", {}, `/logs/${encodeURIComponent(messageId)}`);
    }

    /** Lists the purchased voice numbers. Requires an API key. */
    @requireAuth("messaging")
    getVoiceNumbers (props?: GetVoiceNumbersProps): Promise<VoiceResponse> {
        const query = buildQueryString({
            number_id: props?.numberId,
            agent_id: props?.agentId,
            status: props?.status,
            phone_number: props?.phoneNumber
        });
        return this.sendRequest<VoiceResponse>("messaging", "GET", {}, `/numbers${query}`);
    }
}

export { VoiceClient };
