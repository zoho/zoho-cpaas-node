const MAX_IDEMPOTENCY_KEY_LENGTH = 100;

/**
 * Validates the optional `idempotencyKey` of a send / place-call request.
 * Returns an error message, or `null` when the value is absent or valid.
 */
function checkIdempotencyKey (value: unknown): string | null {
    if (value === undefined) {
        return null;
    }
    if (typeof value !== "string") {
        return "'idempotencyKey' must be a string.";
    }
    return value.length > MAX_IDEMPOTENCY_KEY_LENGTH ?
        `'idempotencyKey' must not exceed ${MAX_IDEMPOTENCY_KEY_LENGTH} characters.` :
        null;
}

export { MAX_IDEMPOTENCY_KEY_LENGTH, checkIdempotencyKey };
