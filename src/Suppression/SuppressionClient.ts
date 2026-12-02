/* eslint-disable camelcase */
import { BaseModel } from "../BaseModel/BaseModel";
import { formatToDMYDate } from "../utils/dateUtil";
import type { AddToDNDList, DeleteDNDEntry, DNDType, GetAllDNDList, SuppressionListResponse, SuppressionMutationResponse, UpdateDNDEntry } from "./types";
import { requireAuthenticationClient, requireParam } from "../utils/decorators";
import { ValidationError } from "../Authentication/ErrorClass";

// ---------------------------------------------------------------------------
// Structural validators — split on "." and match each label with an unambiguous
// pattern so a failing string cannot trigger exponential backtracking (ReDoS).
// ---------------------------------------------------------------------------

const TLD = /^[\p{L}\p{M}]{2,22}$/u;
const LABEL = /^[\p{L}\p{N}\p{M}]+(?:-+[\p{L}\p{N}\p{M}]+)*$/u;
const LABEL_UNDERSCORE = /^[\p{L}\p{N}\p{M}_]+(?:-+[\p{L}\p{N}\p{M}]+)*$/u;
const EMAIL_LABEL = /^[\p{L}\p{N}\p{M}]+(?:[-_]+[\p{L}\p{N}\p{M}]+)*$/u;
const EMAIL_LOCAL = /^[\p{L}\p{M}\p{N}_][\p{L}\p{M}\p{N}_+\-.!'&]*$/u;

function isValidDomainStr (value: string): boolean {
    if (value.length < 4 || value.length > 256) {
        return false;
    }
    const labels = value.split(".");
    if (labels.length < 2) {
        return false;
    }
    const tld = labels.pop()!;
    const second = labels.pop()!; // label before the TLD may not contain "_"
    return TLD.test(tld) && LABEL.test(second) && labels.every((label) => LABEL_UNDERSCORE.test(label));
}

function isValidEmailStr (value: string): boolean {
    const at = value.indexOf("@");
    if (at < 1 || value.indexOf("@", at + 1) !== -1) {
        return false;
    }
    const domain = value.slice(at + 1);
    if (domain.length < 4 || domain.length > 256) {
        return false;
    }
    const labels = domain.split(".");
    if (labels.length < 2) {
        return false;
    }
    const tld = labels.pop()!;
    return EMAIL_LOCAL.test(value.slice(0, at)) && TLD.test(tld) && labels.every((label) => EMAIL_LABEL.test(label));
}

function rejectUnlessDndType (dndType: string | undefined): Promise<never> | null {
    if (dndType !== "email" && dndType !== "domain") {
        return Promise.reject(new ValidationError("'dndType' must be 'email' or 'domain'."));
    }
    return null;
}

class SuppressionClient extends BaseModel {
    override basePath = "/suppressions";

    /**
     * Retrieves the suppression (DND) list entries for a given type.
     * Supports filtering by date range, pagination, agent key, and a search value.
     *
     * @param dndType - The type of DND entries to retrieve: `"email"` or `"domain"`.
     * @param dateFrom - Optional start date filter. Accepts a `Date`, ISO string, or timestamp.
     * @param dateTo - Optional end date filter. Accepts a `Date`, ISO string, or timestamp.
     * @param limit - Maximum number of entries to return.
     * @param offset - Number of entries to skip (for pagination).
     * @param agentKey - Optional agent key to scope results.
     * @param searchValue - Optional search string to filter entries by value.
     */
    @requireParam("dndType")
    @requireAuthenticationClient
    getSuppressionList (props: GetAllDNDList | null): Promise<SuppressionListResponse> {
        const { dateFrom: date_from, dateTo: date_to, limit, offset, agentKey: mailagent_key, searchValue: search_value, dndType } = props!;
        const invalidType = rejectUnlessDndType(dndType);
        if (invalidType) {
            return invalidType;
        }

        const formattedDateFrom = date_from ? formatToDMYDate(date_from) : undefined;
        const formattedDateTo = date_to ? formatToDMYDate(date_to) : undefined;

        if (date_from && !formattedDateFrom) {
            return Promise.reject(new ValidationError("Invalid value for 'dateFrom'. Please provide a valid Date object or date string."));
        }
        if (date_to && !formattedDateTo) {
            return Promise.reject(new ValidationError("Invalid value for 'dateTo'. Please provide a valid Date object or date string."));
        }

        const queryParams = new URLSearchParams({
            ...(formattedDateFrom ? { date_from: formattedDateFrom } : {}),
            ...(formattedDateTo ? { date_to: formattedDateTo } : {}),
            ...(limit !== undefined ? { limit: limit.toString() } : {}),
            ...(offset !== undefined ? { offset: offset.toString() } : {}),
            ...(mailagent_key ? { mailagent_key } : {}),
            ...(search_value ? { search_value } : {})
        });

        const query = queryParams.toString() ? `?${queryParams.toString()}` : "";
        return this.triggerRequest<SuppressionListResponse>("GET", {}, `/${encodeURIComponent(dndType!)}${query}`);
    }

    /**
     * Adds one or more entries to the suppression (DND) list.
     *
     * @param dndType - The type of DND entry: `"email"` or `"domain"`.
     * @param values - List of email addresses or domain names to suppress.
     * @param action - Action to apply: `"reject"`, `"suppress"`, or `"suppress_tracking"`.
     *   **Note:** `"suppress_tracking"` is only applicable when `dndType` is `"email"`.
     * @param agentKeys - Optional list of agent keys to scope the entry. Defaults to all agents.
     * @param description - Optional description for the entry.
     */
    @requireParam("dndType")
    @requireParam("action")
    @requireAuthenticationClient
    addSuppressionEntry (props: AddToDNDList | null): Promise<SuppressionMutationResponse> {
        return this.addUpdateDND(props, "POST");
    }

    /**
     * Updates one or more existing entries in the suppression (DND) list.
     * Accepts the same parameters as `addSuppressionEntry`.
     */
    @requireParam("dndType")
    @requireParam("action")
    @requireAuthenticationClient
    updateSuppressionEntry (props: UpdateDNDEntry | null): Promise<SuppressionMutationResponse> {
        return this.addUpdateDND(props, "PUT");
    }

    /**
     * Removes one or more entries from the suppression (DND) list.
     * The API responds with `204 No Content` on success, so the resolved value is `void`.
     *
     * @param dndType - The type of DND entry to delete: `"email"` or `"domain"`.
     * @param values - List of email addresses or domain names to remove.
     */
    @requireParam("dndType")
    @requireParam("values")
    @requireAuthenticationClient
    deleteSuppressionEntry (props: DeleteDNDEntry | null): Promise<void> {
        const { dndType, values } = props!;
        const invalidType = rejectUnlessDndType(dndType);
        if (invalidType) {
            return invalidType;
        }

        if (values.length === 0) {
            return Promise.reject(new ValidationError("Values are required to delete entries from the suppression list."));
        }

        return this.triggerRequest<void>(
            "DELETE",
            { values },
            `/${encodeURIComponent(dndType!)}`
        );
    }

    private validateValues (values: string[], dndType: DNDType): string[] | null {
        const check = dndType === "email" ? isValidEmailStr : isValidDomainStr;
        const invalid = values.filter((v) => !check(v));
        return invalid.length > 0 ? invalid : null;
    }

    private addUpdateDND (props: AddToDNDList | UpdateDNDEntry | null, method: "POST" | "PUT"): Promise<SuppressionMutationResponse> {
        const { action, agentKeys: mailagent_keys, description, dndType, values } = props!;
        const invalidType = rejectUnlessDndType(dndType);
        if (invalidType) {
            return invalidType;
        }

        if (!values || values.length === 0) {
            return Promise.reject(new ValidationError("Values are required to update entries in the suppression list."));
        }

        if (action === "suppress_tracking" && dndType !== "email") {
            return Promise.reject(new ValidationError("The 'suppress_tracking' action is only applicable when dndType is 'email'."));
        }

        const invalidValues = this.validateValues(values, dndType!);
        if (invalidValues) {
            const label = dndType === "email" ? "email address(es)" : "domain name(s)";
            return Promise.reject(new ValidationError(`Invalid ${label} in values: ${invalidValues.join(", ")}`));
        }

        return this.triggerRequest<SuppressionMutationResponse>(
            method,
            {
                action: action!,
                ...(mailagent_keys ? { mailagent_keys } : {}),
                ...(description ? { description } : {}),
                values
            },
            `/${encodeURIComponent(dndType!)}`
        );
    }
}

export { SuppressionClient };
