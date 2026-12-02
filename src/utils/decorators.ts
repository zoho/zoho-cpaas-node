type WithAuthClient = { authenticationClient: object | null; constructor: { name: string } };

function requireAuthenticationClient (
    _target: object,
    _propertyKey: string,
    descriptor: PropertyDescriptor
): PropertyDescriptor {
    const originalMethod = descriptor.value as ((this: WithAuthClient, ...args: unknown[]) => unknown) | undefined;

    if (!originalMethod) {
        return descriptor;
    }

    descriptor.value = function (this: WithAuthClient, ...args: unknown[]) {
        if (!this.authenticationClient) {
            const err = new Error(
                `Authentication client is not set. Please set the authentication client for this ${this.constructor.name} instance before utilizing this method.`
            );
            return Promise.reject(err);
        }
        return originalMethod.apply(this, args);
    };

    return descriptor;
}

/**
 * Decorator factory that validates the named parameter in the first argument object is non-empty.
 * Rejects with a descriptive error before the method body runs.
 *
 * @example
 * \@requireParam("domainKey")
 * getDomainDetails({ domainKey }: { domainKey: string }) { ... }
 */
function requireParam (paramName: string) {
    return (_target: object,
        _propertyKey: string,
        descriptor: PropertyDescriptor): PropertyDescriptor => {
        const originalMethod = descriptor.value as ((this: { constructor: { name: string } }, ...args: unknown[]) => unknown) | undefined;

        if (!originalMethod) {
            return descriptor;
        }

        descriptor.value = function (this: { constructor: { name: string } }, ...args: unknown[]) {
            const firstArg = args[0] as Record<string, unknown> | undefined;
            const value = firstArg?.[paramName];
            if (!value) {
                return Promise.reject(new Error(
                    `'${paramName}' is required to perform this operation. Please provide a valid value when calling ${this.constructor.name}.${_propertyKey}.`
                ));
            }
            return originalMethod.apply(this, args);
        };

        return descriptor;
    };
}

type WithAuthPolicy = {
    getAuthError: (group: never, operation: string) => Error | null;
    constructor: { name: string };
};

/**
 * Rejects before the method body runs when the client has no credential allowed for the operation group.
 * The credential rules live in the client (`OPERATION_AUTH`), so changing them needs no change here.
 *
 * @example
 * \@requireAuth("templates")
 * getAllTemplates() { ... }
 */
function requireAuth<TGroup extends string> (group: TGroup) {
    return (_target: object,
        propertyKey: string,
        descriptor: PropertyDescriptor): PropertyDescriptor => {
        const originalMethod = descriptor.value as ((this: WithAuthPolicy, ...args: unknown[]) => unknown) | undefined;

        if (!originalMethod) {
            return descriptor;
        }

        descriptor.value = function (this: WithAuthPolicy, ...args: unknown[]) {
            const error = (this.getAuthError as (g: TGroup, operation: string) => Error | null)(group, `${this.constructor.name}.${propertyKey}`);
            return error ? Promise.reject(error) : originalMethod.apply(this, args);
        };

        return descriptor;
    };
}

export { requireAuthenticationClient, requireParam, requireAuth, type WithAuthClient, type WithAuthPolicy };
