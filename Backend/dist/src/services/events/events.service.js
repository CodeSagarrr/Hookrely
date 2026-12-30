import { withTransaction } from "../../configs/db.js";
import { createDelivery, findDeliveryById, } from "../../repositories/deliveries/deliveries.js";
import { getEndpointById } from "../../repositories/endpoints/endpoints.js";
import { createEvent, findEventByKey, findOneEventsById, findFilteredEvents, } from "../../repositories/events/events.js";
import ApiError from "../../utils/ApiError.js";
import { logger } from "../../utils/logger.js";
const MAX_PAYLOAD_SIZE = 256 * 1024; // KB
const EVENT_TYPE_REGEX = /^[a-z0-9][a-z0-9_.-]{0,99}$/;
export const createEventOrDeliveryService = async (tenant_id, endpoint_id, idempotencyKey, event_type, payLoad) => {
    if (typeof event_type !== "string" || !EVENT_TYPE_REGEX.test(event_type)) {
        logger.warn({ event_type }, "event_type are not valid!");
        throw new ApiError(422, "'event' must be a valid string");
    }
    if (typeof payLoad !== "object" || Array.isArray(payLoad) || !payLoad) {
        logger.warn({ payLoad }, "Inputs are not valid!");
        throw new ApiError(422, "Inputs are not valid!");
    }
    const payLoadSize = Buffer.byteLength(JSON.stringify(payLoad), "utf-8");
    if (payLoadSize > MAX_PAYLOAD_SIZE) {
        logger.error({ payLoadSize }, `payLoad exceeds the 256 KB limit (${payLoadSize} bytes received`);
        throw new ApiError(413, `payLoad exceeds the 256 KB limit (${payLoadSize} bytes received`);
    }
    const endpoint = await getEndpointById(tenant_id, endpoint_id);
    if (!endpoint) {
        logger.error({ endpoint }, "Endpoint is not found");
        throw new ApiError(404, "Endpoint is not found");
    }
    if (endpoint.status === "disabled") {
        logger.error({ endpoint }, "Endpoint is disables");
        throw new ApiError(409, "Endpoint is disables");
    }
    try {
        return await withTransaction(async (client) => {
            const event = await createEvent(client, tenant_id, endpoint_id, event_type, payLoad, idempotencyKey);
            if (event) {
                const deliveryPayLoad = {
                    tenant_id,
                    event_id: event.id,
                    endpoint_id,
                    max_attempts: 8,
                };
                const delivery = await createDelivery(client, deliveryPayLoad);
                return { event, delivery, is_replay: false };
            }
            else {
                if (!idempotencyKey) {
                    logger.error({ tenant_id, endpoint_id }, "Idempotency key missing on conflict!");
                    throw new ApiError(400, "Idempotency key is required for replay");
                }
                const getCurrentEvent = await findEventByKey(client, tenant_id, idempotencyKey);
                if (!getCurrentEvent) {
                    logger.error({ tenant_id, idempotencyKey }, "Existing event not found!");
                    throw new ApiError(404, "Existing event not found");
                }
                const getCurrentDelivery = await findDeliveryById(client, tenant_id, getCurrentEvent.id);
                if (!getCurrentDelivery) {
                    logger.error({ eventId: getCurrentEvent.id }, "Existing delivery not found!");
                    throw new ApiError(404, "Existing delivery not found");
                }
                return {
                    event: getCurrentEvent,
                    delivery: getCurrentDelivery,
                    is_replay: true,
                };
            }
        });
    }
    catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }
        logger.error({ error }, "Error while creating event or delivery");
        throw new ApiError(500, error.message || "Error while creating event or delivery");
    }
};
export const getFilterEventsService = async (tenant_id, filters) => {
    try {
        let limit = "5";
        let query = `
    SELECT e.id event_id , e.created_at event_created_at , latest_delivery.id delivery_id ,latest_delivery.status , latest_delivery.attempt_count , latest_delivery.delivered_at , latest_delivery.delivery_created_at
    FROM events e
    LEFT JOIN LATERAL ( SELECT d.id , d.status , d.attempt_count , d.delivered_at , d.created_at delivery_created_at FROM deliveries d WHERE d.tenant_id = e.tenant_id AND d.event_id = e.id ORDER BY d.created_at DESC, d.id DESC LIMIT 1) latest_delivery ON true
    WHERE e.tenant_id = $1
  `;
        let values = [tenant_id];
        if (filters) {
            if (filters.created_at && filters.event_id) {
                values.push(filters.created_at, filters.event_id);
                query += `AND (e.created_at, e.id) < ($2, $3)`;
                if (filters.status) {
                    values.push(filters.status);
                    query += `AND latest_delivery.status = $4`;
                }
                values.push(limit + 1);
                query += `
         ORDER BY e.created_at DESC, e.id DESC
         LIMIT $${values.length}
        `;
            }
        }
        const response = await findFilteredEvents(query, values);
        if (!response || response.length <= 0) {
            logger.error({ event: response[0] }, "No filtered events");
            throw new ApiError(404, "No filtered events");
        }
        return response;
    }
    catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }
        logger.error({ error }, "Error occured in event");
        throw new ApiError(500, error.message || "Error occured in event");
    }
};
export const getEventService = async (tenant_id, event_id) => {
    try {
        if (typeof event_id !== "string" || event_id === "" || !event_id) {
            logger.warn({ event_id }, "Event id should be valid string!");
            throw new ApiError(400, "Event id should be valid string!");
        }
        const event = await findOneEventsById(tenant_id, event_id);
        if (!event) {
            logger.error({ event }, "Event not found!");
            throw new ApiError(500, "Event not found!");
        }
        return event;
    }
    catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }
        logger.error({ error }, "Error occured in event");
        throw new ApiError(500, error.message || "Error occured in event");
    }
};
//# sourceMappingURL=events.service.js.map