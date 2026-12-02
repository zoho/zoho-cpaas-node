import { buildQueryString } from "../utils/queryBuilder";
import type { GetTemplatesProps } from "./types";

function buildTemplatesQuery (props?: GetTemplatesProps): string {
    const { offset, limit, entityKey, templateKey, templateAlias, templateName, status } = props ?? {};
    return buildQueryString({
        offset,
        limit,
        entity_key: entityKey,
        template_key: templateKey,
        template_alias: templateAlias,
        template_name: templateName,
        status
    });
}

export { buildTemplatesQuery };
