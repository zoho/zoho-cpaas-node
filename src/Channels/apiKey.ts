import { ValidationError } from "../Authentication/ErrorClass";

const API_KEY_PREFIX = "Zoho-enczapikey";

/**
 * Returns the `Authorization` header value for a ZeptoMail enczapikey credential.
 * Accepts the raw key or the full `Zoho-enczapikey <key>` value; the prefix is added when missing.
 */
function normalizeApiKey (apiKey: string, fieldLabel = "apiKey"): string {
    const trimmed = apiKey.trim();
    if (!trimmed) {
        throw new ValidationError(`'${fieldLabel}' must not be empty.`);
    }
    if (/[\r\n]/.test(trimmed)) {
        throw new ValidationError(`'${fieldLabel}' contains invalid characters.`);
    }

    const prefixPattern = new RegExp(`^${API_KEY_PREFIX}\\s+`, "i");
    const key = trimmed.replace(prefixPattern, "");
    if (!key || key.toLowerCase() === API_KEY_PREFIX.toLowerCase()) {
        throw new ValidationError(`'${fieldLabel}' must not be empty.`);
    }
    return `${API_KEY_PREFIX} ${key}`;
}

export { normalizeApiKey, API_KEY_PREFIX };
