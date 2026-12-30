import { createDeliveryReplay, findOneDeliveryById, getFilterDeliveries, } from "../../repositories/deliveries/deliveries.js";
import { findEventsByIdWithDeliveryOrEndpoint, } from "../../repositories/events/events.js";
import ApiError from "../../utils/ApiError.js";
import { logger } from "../../utils/logger.js";
export const createReplayDeliveryService = async (tenant_id, event_id) => {
    try {
        const event = await findEventsByIdWithDeliveryOrEndpoint(tenant_id, event_id);
        if (!event) {
            logger.error({ id: event_id }, "Event not found!");
            throw new ApiError(404, "Event not found!");
        }
        if (event && event.endpoint_status === "disabled") {
            logger.error({ id: event_id, endpoint_id: event.endpoint_id }, "endpoint is disabled!");
            throw new ApiError(409, "Event not found!");
        }
        if (event && ["pending", "in_progress"].includes(event.delivery_status)) {
            logger.error({ id: event.event_id, delivery_id: event.delivery_id }, "delivery in progress!");
            throw new ApiError(409, "delivery in progress!");
        }
        const endpoint_id = event.endpoint_id;
        const MAX_ATTEMPTS = 8;
        const response = await createDeliveryReplay(tenant_id, event_id, endpoint_id, MAX_ATTEMPTS, true);
        if (!response) {
            logger.error({ id: event.event_id }, "New delivery creation failed!");
            throw new ApiError(400, "New delivery creation failed!");
        }
        return response;
    }
    catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }
        logger.error({ error: error.message }, "Error fdrom delivery service");
        throw new ApiError(500, "Error fdrom delivery service");
    }
};
export const getFilterDeliveriesService = async (tenant_id, filters) => {
    let limit = "5";
    let query = `
        SELECT id delivery_id , status , attempt_count , delivered_at , created_at 
        FROM deliveries
        WHERE tenant_id = $1
        `;
    try {
        let values = [tenant_id];
        if (filters) {
            if (filters.created_at && filters.delivery_id) {
                query += `AND (created_at , id) < ($2 , $3)`;
                values.push(filters.created_at, filters.delivery_id);
            }
            if (filters.status) {
                query += `AND status = $4`;
                values.push(filters.status);
            }
            query += `
            ORDER BY created_at DESC , id DESC
            LIMIT $${values.length}
        `;
            values.push(limit);
        }
        const response = await getFilterDeliveries(query, values);
        if (!response || response.length <= 0) {
            logger.error({ delivery: response[0] }, "No filtered deliveries");
            throw new ApiError(404, "No filtered deliveries");
        }
        return response;
    }
    catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }
        logger.error({ error: error.message }, "Error fdrom delivery service");
        throw new ApiError(500, "Error fdrom delivery service");
    }
};
export const getOneDeliveryService = async (tenant_id, delivery_id) => {
    try {
        if (!delivery_id) {
            logger.error({ delivery_id }, "No delivery selected");
            throw new ApiError(400, "No delivery selected");
        }
        const response = await findOneDeliveryById(tenant_id, delivery_id);
        if (!response) {
            logger.error({ delivery: "delivery" }, "Not found");
            throw new ApiError(404, "Not found");
        }
        return response;
    }
    catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }
        logger.error({ error: error.message }, "Error fdrom delivery service");
        throw new ApiError(500, "Error fdrom delivery service");
    }
};
//# sourceMappingURL=deliveries.service.js.map