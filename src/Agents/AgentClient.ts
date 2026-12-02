import { BaseModel } from "../BaseModel/BaseModel";
import { requireAuthenticationClient, requireParam } from "../utils/decorators";
import type { AddAgentDataType, UpdateAgentDataType, AgentKeyParam, RevokeAPIKeyParam, DeleteSMTPPasswordParam, GetAllAgentsResponse, AgentDetailResponse, GetAPIKeysResponse, GetSMTPListResponse, GenerateSMTPPasswordResponse } from "./types";

class AgentClient extends BaseModel {
    override basePath = "/agents";

    /** Returns all mail agents associated with the account. */
    @requireAuthenticationClient
    getAllAgents (): Promise<GetAllAgentsResponse> {
        return this.triggerRequest<GetAllAgentsResponse>("GET", {}, "");
    }

    /**
     * Creates a new mail agent.
     *
     * @param agentName - Display name for the agent.
     * @param description - Brief description of the agent's purpose.
     */
    @requireParam("agentName")
    @requireParam("description")
    @requireAuthenticationClient
    addAgent (agentData: AddAgentDataType): Promise<AgentDetailResponse> {
        return this.triggerRequest<AgentDetailResponse>(
            "POST",
            {
                mailagent_name: agentData.agentName,
                description: agentData.description
            },
            ""
        );
    }

    /**
     * Updates an existing mail agent's name and description.
     *
     * @param agentKey - Unique key of the agent to update.
     * @param agentName - New display name.
     * @param description - New description.
     */
    @requireParam("agentKey")
    @requireParam("agentName")
    @requireParam("description")
    @requireAuthenticationClient
    updateAgent (agentData: UpdateAgentDataType): Promise<AgentDetailResponse> {
        return this.triggerRequest<AgentDetailResponse>(
            "PUT",
            {
                mailagent_name: agentData.agentName,
                description: agentData.description
            },
            `/${encodeURIComponent(agentData.agentKey)}`
        );
    }

    /**
     * Permanently deletes a mail agent.
     *
     * @param agentKey - Unique key of the agent to delete.
     *
     * Only agents in `shutdown` status can be deleted.
     */
    @requireParam("agentKey")
    @requireAuthenticationClient
    deleteAgent ({ agentKey }: AgentKeyParam): Promise<void> {
        return this.triggerRequest<void>("DELETE", {}, `/${encodeURIComponent(agentKey)}`);
    }

    /**
     * Lists all API keys for the specified agent.
     *
     * @param agentKey - Unique key of the agent.
     */
    @requireParam("agentKey")
    @requireAuthenticationClient
    getAPIKeys ({ agentKey }: AgentKeyParam): Promise<GetAPIKeysResponse> {
        return this.triggerRequest<GetAPIKeysResponse>("GET", {}, `/${encodeURIComponent(agentKey)}/apikeys`);
    }

    /**
     * Revokes an existing API key for an agent.
     *
     * @param agentKey - Unique key of the agent.
     * @param id - The ID of the API key to revoke.
     */
    @requireParam("id")
    @requireParam("agentKey")
    @requireAuthenticationClient
    revokeAPIKey ({ agentKey, id }: RevokeAPIKeyParam): Promise<void> {
        return this.triggerRequest<void>("DELETE", {}, `/${encodeURIComponent(agentKey)}/apikeys/${encodeURIComponent(id)}`);
    }

    /**
     * Lists all SMTP passwords for the specified agent.
     *
     * @param agentKey - Unique key of the agent.
     */
    @requireParam("agentKey")
    @requireAuthenticationClient
    getSMTPList ({ agentKey }: AgentKeyParam): Promise<GetSMTPListResponse> {
        return this.triggerRequest<GetSMTPListResponse>("GET", {}, `/${encodeURIComponent(agentKey)}/short-passwords`);
    }

    /**
     * Generates a new SMTP password for the specified agent.
     *
     * @param agentKey - Unique key of the agent.
     */
    @requireParam("agentKey")
    @requireAuthenticationClient
    generateSMTPPassword ({ agentKey }: AgentKeyParam): Promise<GenerateSMTPPasswordResponse> {
        return this.triggerRequest<GenerateSMTPPasswordResponse>("POST", {}, `/${encodeURIComponent(agentKey)}/short-passwords`);
    }

    /**
     * Deletes an SMTP password for the specified agent.
     *
     * @param agentKey - Unique key of the agent.
     * @param passwordId - ID of the SMTP password to delete.
     */
    @requireParam("passwordId")
    @requireParam("agentKey")
    @requireAuthenticationClient
    deleteSMTPPassword ({ agentKey, passwordId }: DeleteSMTPPasswordParam): Promise<void> {
        return this.triggerRequest<void>("DELETE", {}, `/${encodeURIComponent(agentKey)}/short-passwords/${encodeURIComponent(passwordId)}`);
    }
}

export { AgentClient };