import { BaseModel } from "../BaseModel/BaseModel";
import { requireAuthenticationClient, requireParam } from "../utils/decorators";
import { ValidationError } from "../Authentication/ErrorClass";
import type { addDomainProps, updateDomainProps, GetAllDomainsResponse, GetDomainDetailsResponse, DomainDetailResponse } from "./types";

class DomainClient extends BaseModel {
    override basePath = "/domains";

    /**
     * Retrieves a list of all domains associated with the account.
     */
    @requireAuthenticationClient
    getAllDomains (): Promise<GetAllDomainsResponse> {
        return this.triggerRequest<GetAllDomainsResponse>("GET", {}, "");
    }

    /**
     * Fetches the details of a specific domain.
     *
     * @param domainKey - The unique key identifying the domain.
     */
    @requireParam("domainKey")
    @requireAuthenticationClient
    getDomainDetails ({ domainKey }: { domainKey: string }): Promise<GetDomainDetailsResponse> {
        return this.triggerRequest<GetDomainDetailsResponse>("GET", {}, `/${encodeURIComponent(domainKey)}`);
    }

    /**
     * Adds a new domain to the account.
     *
     * @param domainName - The domain name to add.
     * @param bounceDomainPrefix - Prefix used to form the bounce sub-domain (e.g. `"bounce-zem"`).
     * @param agentKeys - Optional list of agent keys to associate with the domain.
     */
    @requireParam("bounceDomainPrefix")
    @requireParam("domainName")
    @requireAuthenticationClient
    addDomain (prop: addDomainProps | null): Promise<DomainDetailResponse> {
        const { domainName, bounceDomainPrefix, agentKeys } = prop!;

        return this.triggerRequest<DomainDetailResponse>(
            "POST",
            {
                domain_name: domainName!,
                sub_domain_prefix: bounceDomainPrefix!,
                ...(agentKeys ? { mailagent_keys: agentKeys } : {})
            },
            ""
        );
    }

    /**
     * Updates the details of an existing domain.
     * At least one of `newDomainName`, `newBounceDomainPrefix`, `associateAgents`,
     * or `disassociateAgents` must be provided.
     *
     * @param domainKey - The unique key identifying the domain to update.
     * @param newDomainName - Optional new domain name.
     * @param newBounceDomainPrefix - Optional new bounce domain prefix.
     * @param associateAgents - Optional agent keys to associate with the domain.
     * @param disassociateAgents - Optional agent keys to disassociate from the domain.
     */
    @requireParam("domainKey")
    @requireAuthenticationClient
    updateDomain (props: updateDomainProps | null): Promise<DomainDetailResponse> {
        const { domainKey, newDomainName, newBounceDomainPrefix, associateAgents, disassociateAgents } = props!;

        if (!newDomainName && !newBounceDomainPrefix && !associateAgents && !disassociateAgents) {
            return Promise.reject(new ValidationError(
                "At least one field (newDomainName, newBounceDomainPrefix, associateAgents, disassociateAgents) is required to update domain details."
            ));
        }

        return this.triggerRequest<DomainDetailResponse>(
            "PUT",
            {
                ...(newDomainName ? { new_domain: newDomainName } : {}),
                ...(newBounceDomainPrefix ? { new_sub_domain_prefix: newBounceDomainPrefix } : {}),
                ...(associateAgents ? { associate_mailagents: associateAgents } : {}),
                ...(disassociateAgents ? { unassociate_mailagents: disassociateAgents } : {})
            },
            `/${encodeURIComponent(domainKey!)}`
        );
    }

    /**
     * Initiates domain verification for the specified domain.
     *
     * @param domainKey - The unique key identifying the domain to verify.
     */
    @requireParam("domainKey")
    @requireAuthenticationClient
    verifyDomain ({ domainKey }: { domainKey: string }): Promise<DomainDetailResponse> {
        return this.triggerRequest<DomainDetailResponse>("PUT", {}, `/${encodeURIComponent(domainKey)}/verify`);
    }

    /**
     * Permanently deletes the specified domain from the account.
     *
     * @param domainKey - The unique key identifying the domain to delete.
     */
    @requireParam("domainKey")
    @requireAuthenticationClient
    deleteDomain ({ domainKey }: { domainKey: string }): Promise<void> {
        return this.triggerRequest<void>("DELETE", {}, `/${encodeURIComponent(domainKey)}`);
    }
}

export { DomainClient };
