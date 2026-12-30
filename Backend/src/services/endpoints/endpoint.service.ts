import ApiError from "../../utils/ApiError.js";
import { logger } from "../../utils/logger.js";
import {
  createEndpoint,
  getEndpointById,
  getEndpointByIdAndUpdate,
  getEndpoints,
  getEndpointsCount,
  rotateSecretByEndpointId,
} from "../../repositories/endpoints/endpoints.js";
import { validateEndpointUrl } from "../../utils/url-safety/url-safety.js";
import { dnsValidation } from "../../utils/url-safety/dns-safety.js";
import { generateSigningSecret } from "../../utils/encryption/aes-256-gcm.js";

interface EndpointPayload {
  url: string;
  description?: string;
}

interface UpdateEndpointPayLoad {
  url?: string;
  description?: string;
  status?: string;
}

async function checkFullURLSecurity(url: string) {
  const isValidatedURL = validateEndpointUrl(url);

  if (!isValidatedURL.valid) {
    logger.warn(
      { url: url, reason: isValidatedURL.reason },
      "Invalid endpoint URL",
    );
    throw new ApiError(422, "invalid_endpoint_url");
  }

  // 3. Resolve and validate DNS
  const hostname = isValidatedURL.url.hostname.replace(/^\[|\]$/g, "");

  try {
    await dnsValidation(hostname);
  } catch (error) {
    logger.warn({ hostname, error }, "Endpoint DNS validation failed");
    throw new ApiError(422, "invalid_endpoint_url");
  }
}

export const createEndpointService = async (
  tenant_id: string,
  payLoad: EndpointPayload,
) => {
  if (!payLoad.url) {
    logger.error({ field: payLoad.url }, "Input missing");
    throw new ApiError(401, "Input missing");
  }
  // 1. Check tenant endpoint limit
  const endpoints_count = await getEndpointsCount(tenant_id);

  if (endpoints_count >= 20) {
    logger.warn(
      { tenant_id, endpoints_count },
      "Tenant endpoint limit reached",
    );
    throw new ApiError(409, "limit_reached");
  }

  // 2. Validate URL
  await checkFullURLSecurity(payLoad.url);

  // 4. Generate and encrypt signing secret
  const signingSecret = generateSigningSecret();

  // 5. Store encrypted secret
  const response = await createEndpoint(
    tenant_id,
    payLoad.url,
    JSON.stringify(signingSecret.enc_key),
    payLoad.description || "",
  );

  if (!response) {
    throw new ApiError(500, "Endpoint creation failed");
  }

  // 6. Return signing secret only once
  return {
    ...response,
    signing_secret: signingSecret.enc_key,
  };
};

export const getEndpointsService = async (tenant_id: string) => {
  try {
    const response = await getEndpoints(tenant_id);

    if (!response || response.length <= 0) {
      logger.warn({ response: response }, "No endpoints found!");
      throw new ApiError(404, "No Endpoints found");
    }

    return response;
  } catch (error: any) {
    logger.error({ error }, "Error occured while getting endpoints!");
    throw new ApiError(500, error.message || "Internal server error");
  }
};

export const getEndpointByIdService = async (tenant_id: string, id: string) => {
  try {
    const response = await getEndpointById(tenant_id, id);

    if (!response) {
      logger.warn({ response: response.id }, "No endpoint found!");
      throw new ApiError(404, "No Endpoint found");
    }

    return response;
  } catch (error: any) {
    logger.error({ error }, "Error occured while getting endpoints!");
    throw new ApiError(500, error.message || "Internal server error");
  }
};

export const updateEndpointService = async (
  tenant_id: string,
  id: string,
  payLoad: UpdateEndpointPayLoad,
) => {
  const allowFields = ["url", "description", "status"];
  const fieldsToUpdate = Object.keys(payLoad).filter((key) =>
    allowFields.includes(key),
  );

  if (!fieldsToUpdate || fieldsToUpdate.length <= 0) {
    logger.warn({ fieldsToUpdate }, "No valid fields provided for update");
    throw new ApiError(400, "No valid fields provided for update");
  }

  // 2. Validate URL
  if (fieldsToUpdate.includes("url")) {
    if (typeof payLoad.url !== "string" || !payLoad.url) {
      throw new ApiError(422, "invalid_endpoint_url");
    }

    await checkFullURLSecurity(payLoad.url);
  }

  const values = fieldsToUpdate.map(
    (field) => payLoad[field as keyof UpdateEndpointPayLoad],
  );
  const setClause = fieldsToUpdate
    .map((field, index) => `"${field}" = $${index + 1}`)
    .join(", ");

  const idParam = values.length + 1;
  const tenantParam = values.length + 2;

  const query = `
  UPDATE endpoints
  SET updated_at = NOW(), ${setClause}
  WHERE id = $${idParam} AND tenant_id = $${tenantParam}
  RETURNING id, url, status, description, updated_at;
`;

  values.push(id, tenant_id);

  try {
    const response = await getEndpointByIdAndUpdate(query, values);

    if (!response) {
      logger.warn({ response }, "Failed while updating");
      throw new ApiError(400, "Failed while updating");
    }

    return response;
  } catch (error: any) {
    logger.error({ error }, "Error occured while updating endpoints!");
    throw new ApiError(500, error.message || "Internal server error");
  }
};

export const rotatingSecretService = async (tenant_id: string, id: string) => {
  try {
    const newSecretPayLoad = generateSigningSecret();
    const response = await rotateSecretByEndpointId(
      tenant_id,
      id,
      JSON.stringify(newSecretPayLoad.enc_key),
    );

    if (!response) {
      logger.error({ response }, "Failed while updating secret!");
      throw new ApiError(400, "Failed while updating secret");
    }

    return {
      ...response,
      signing_secret: newSecretPayLoad.enc_key,
    };
  } catch (error: any) {
    logger.error({ error }, "Error occured while updating secret!");
    throw new ApiError(500, error.message || "Internal server error");
  }
};
