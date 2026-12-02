/** Accepted scalar values for a URL query parameter. */
export type QueryParamValue = string | number | boolean | undefined | null | Array<string | number | boolean>;

/**
 * Builds a URL query string from a flat key→value map.
 * Entries with `undefined` or `null` values are omitted. Array values are appended once per item (`k=a&k=b`).
 * Returns a string that starts with `"?"` when non-empty, or `""` when all values were omitted.
 *
 * @example
 * buildQueryString({ limit: 10, offset: undefined, subject: "hello" })
 * // => "?limit=10&subject=hello"
 */
export function buildQueryString (params: Record<string, QueryParamValue>): string {
    const qp = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
        if (Array.isArray(value)) {
            value.forEach((item) => qp.append(key, String(item)));
        } else if (value !== undefined && value !== null) { // Need to allow 0 too.
            qp.append(key, String(value));
        }
    }
    const s = qp.toString();
    return s ? `?${s}` : "";
}
