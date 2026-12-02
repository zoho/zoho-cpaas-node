import { BaseModel } from "../BaseModel/BaseModel";
import { formatToDMYDate } from "../utils/dateUtil";
import { buildQueryString } from "../utils/queryBuilder";
import type { GetEmailLogsProps, EmailLogsListResponse, EmailDetailResponse } from "./types";
import { requireAuthenticationClient, requireParam } from "../utils/decorators";
import { ValidationError } from "../Authentication/ErrorClass";

class EmailLogsClient extends BaseModel {
    override basePath = "/email";

    /**
     * Retrieves a (paginated) list of email logs matching the supplied filters.
     * All parameters are optional; omitting them returns the most recent logs.
     *
     * @param mailAgentKey - Filter by agent key.
     * @param requestId - Filter by email request ID.
     * @param dateFrom - Start of the date range. Accepts a `Date`, ISO string, or timestamp.
     * @param dateTo - End of the date range. Accepts a `Date`, ISO string, or timestamp.
     * @param from - Filter by sender address.
     * @param to - Filter by To recipient address.
     * @param cc - Filter by CC address.
     * @param bcc - Filter by BCC address.
     * @param recipient - Filter by any recipient (To / CC / BCC).
     * @param offset - Number of records to skip.
     * @param limit - Maximum number of records to return.
     * @param subject - Filter by subject text.
     * @param clientReference - Filter by client reference ID.
     * @param isHardBounced - Return only hard-bounced emails.
     * @param isSoftBounced - Return only soft-bounced emails.
     * @param isMailFailure - Return only process-failed emails.
     * @param isDelivered - Return only delivered emails.
     */
    @requireAuthenticationClient
    getAllEmailLogs (props?: GetEmailLogsProps): Promise<EmailLogsListResponse> {
        const {
            dateFrom, dateTo, from, to, cc, bcc, recipient, offset, limit, subject,
            clientReference, isHardBounced, isSoftBounced, isMailFailure,
            isDelivered, mailAgentKey, requestId
        } = props ?? {};

        const formattedDateFrom = dateFrom ? formatToDMYDate(dateFrom) : undefined;
        const formattedDateTo = dateTo ? formatToDMYDate(dateTo) : undefined;
        if (dateFrom && !formattedDateFrom) {
            return Promise.reject(new ValidationError("Invalid value for 'dateFrom'. Please provide a valid Date object or date string."));
        }
        if (dateTo && !formattedDateTo) {
            return Promise.reject(new ValidationError("Invalid value for 'dateTo'. Please provide a valid Date object or date string."));
        }

        const query = buildQueryString({
            date_from: formattedDateFrom,
            date_to: formattedDateTo,
            from,
            to,
            cc,
            bcc,
            recipient,
            offset,
            limit,
            subject,
            client_reference: clientReference,
            is_hb: isHardBounced,
            is_sb: isSoftBounced,
            is_mailfailure: isMailFailure,
            is_delivered: isDelivered,
            mailagent_key: mailAgentKey,
            request_id: requestId
        });

        return this.triggerRequest<EmailLogsListResponse>("GET", {}, query);
    }

    /**
     * Retrieves the full details of a specific email by its reference ID.
     *
     * @param emailReference - The unique reference ID of the email.
     */
    @requireParam("emailReference")
    @requireAuthenticationClient
    getEmailDetails ({ emailReference }: { emailReference: string }): Promise<EmailDetailResponse> {
        return this.triggerRequest<EmailDetailResponse>("GET", {}, `/email-reference/${encodeURIComponent(emailReference)}`);
    }
}

export { EmailLogsClient };
