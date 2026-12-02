import type { Body, JSONValue } from "../BaseModel/types";
import { AuthenticationError, ValidationError } from "../Authentication/ErrorClass";
import { formatToDMYDate } from "../utils/dateUtil";
import { checkIdempotencyKey } from "../utils/idempotency";
import { buildQueryString } from "../utils/queryBuilder";
import type { BaseLogsProps } from "./types";

// ---------------------------------------------------------------------------
// Authentication policy
// ---------------------------------------------------------------------------

type AuthMode = "apiKey" | "oauth";

/** `messaging` = send, logs and voice numbers. `templates` = template create, read, update and delete. */
type OperationGroup = "messaging" | "templates";

/**
 * The single place that decides which credential each group of operations accepts.
 * The order is the preference when a client holds several credentials.
 *
 * To accept API keys for templates, change `templates` to `["apiKey", "oauth"]`.
 */
const OPERATION_AUTH: Record<OperationGroup, readonly AuthMode[]> = {
    messaging: ["apiKey"],
    templates: ["oauth"]
};

const OAUTH_SCOPES: Record<OperationGroup, string> = {
    messaging: "",
    templates: "Zeptomail.MailTemplates.*"
};

/** Describes what an operation group needs, for error messages. */
function describeAuthRequirement (group: OperationGroup): string {
    const modes = OPERATION_AUTH[group];
    const apiKey = "an API key ('apiKey')";
    const oauth = `OAuth (an 'authenticationClient' with the ${OAUTH_SCOPES[group]} scope)`;

    if (modes.length === 2) {
        return `${apiKey} or ${oauth}`;
    }
    if (modes[0] === "oauth") {
        return `${oauth}. API keys are not accepted for this operation`;
    }
    return `${apiKey}. OAuth is not accepted for this operation`;
}

function missingAuthError (group: OperationGroup, operation: string): AuthenticationError {
    return new AuthenticationError(`${operation} requires ${describeAuthRequirement(group)}.`);
}

/** Builds a request body, dropping keys whose value is `undefined`. */
function compactBody (fields: Record<string, JSONValue | undefined>): Body {
    const body: Body = {};
    for (const [key, value] of Object.entries(fields)) {
        if (value !== undefined) {
            body[key] = value;
        }
    }
    return body;
}

/** Result of a validation check: an error message, or `null` when the input is valid. */
type Check = string | null;

/** Returns a `ValidationError` for the first failed check, or `null` when all checks pass. */
function firstError (...checks: Check[]): ValidationError | null {
    const message = checks.find((check) => check !== null);
    return message === undefined ? null : new ValidationError(message);
}

function checkNonEmptyList (value: unknown[] | undefined, label: string): Check {
    return Array.isArray(value) && value.length > 0 ? null : `${label} must contain at least one item.`;
}

function checkTemplateReference (templateKey?: string, templateAlias?: string): Check {
    return templateKey || templateAlias ? null : "Either 'templateKey' or 'templateAlias' is required.";
}

function checkMaxLength (value: string | undefined, max: number, label: string): Check {
    return value !== undefined && value.length > max ? `'${label}' must not exceed ${max} characters.` : null;
}

const LOG_DATE_FORMATS = [
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/,
    /^\d{2}\/\d{2}\/\d{4}, \d{2}:\d{2} (AM|PM)$/i
];

/**
 * Formats a log date filter, or returns `null` when it is not a valid date.
 * Strings already in a documented log format are passed through unchanged.
 */
function formatLogDate (value: Date | string | number): string | null {
    if (typeof value === "string" && LOG_DATE_FORMATS.some((format) => format.test(value.trim()))) {
        return value.trim();
    }
    return formatToDMYDate(value);
}

function checkLogDates ({ dateFrom, dateTo }: BaseLogsProps): Check {
    if (dateFrom && !formatLogDate(dateFrom)) {
        return "Invalid value for 'dateFrom'. Please provide a valid Date object or date string.";
    }
    if (dateTo && !formatLogDate(dateTo)) {
        return "Invalid value for 'dateTo'. Please provide a valid Date object or date string.";
    }
    return null;
}

/** Query parameters shared by the SMS, WhatsApp and Voice log listing APIs. Dates must be validated with `checkLogDates`. */
function baseLogsQuery (props: BaseLogsProps): Record<string, string | number | undefined> {
    return {
        offset: props.offset,
        limit: props.limit,
        date_from: props.dateFrom ? formatLogDate(props.dateFrom) ?? undefined : undefined,
        date_to: props.dateTo ? formatLogDate(props.dateTo) ?? undefined : undefined,
        client_reference: props.clientReference,
        template_key: props.templateKey,
        template_alias: props.templateAlias,
        request_id: props.requestId,
        message_id: props.messageId
    };
}

function buildLogsQuery (props: BaseLogsProps, extra: Record<string, string | number | boolean | Array<string | number | boolean> | undefined>): string {
    return buildQueryString({ ...baseLogsQuery(props), ...extra });
}

export {
    OPERATION_AUTH,
    describeAuthRequirement,
    missingAuthError,
    type AuthMode,
    type OperationGroup,
    buildLogsQuery,
    checkIdempotencyKey,
    checkLogDates,
    checkMaxLength,
    checkNonEmptyList,
    checkTemplateReference,
    compactBody,
    firstError,
    type Check
};
