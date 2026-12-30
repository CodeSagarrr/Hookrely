import type { Request, Response, NextFunction } from "express";
import {
  createEventOrDeliveryService,
  getEventService,
  getFilterEventsService,
} from "../../services/events/events.service.js";
import { createReplayDeliveryService } from "../../services/deliveries/deliveries.service.js";

export const createEventOrDeliveryController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { tenantId } = req.principle;
    const idempotencyKey = req.get("Idempotency-Key") || null;
    const { endpoint_id, event_type, payload } = req.body;

    const event_type_lower = event_type?.trim().toLowerCase();
    const result = await createEventOrDeliveryService(
      tenantId!,
      endpoint_id,
      idempotencyKey,
      event_type_lower,
      payload,
    );

    req.log.info(
      { event: result.event.id, delivery: result.delivery.id },
      "Success",
    );

    if (result.is_replay) {
      res.setHeader("Idempotent-Replayed", "true");
      return res.status(200).json(result);
    }

    return res.status(202).json({
      success: true,
      data: result,
    });
  } catch (error) {
    req.log.error({ error }, "Error creating event and delivery");
    next(error);
  }
};

export const getFilterEventsController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { tenantId } = req.principle;
    const filters = req.body?.filters;

    const result = await getFilterEventsService(tenantId!, filters);

    req.log.info({ event: result[0].event_id }, "Success");

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    req.log.error({ error: error.message }, "Error occured in controller!");
    next(error);
  }
};

export const getEventController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { tenantId } = req.principle;
    const { id } = req.params;

    const result = await getEventService(tenantId!, String(id));

    req.log.info(
      { event: result.event_id, delivery: result.delivery_id },
      "Success",
    );

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    req.log.error({ error }, "Error creating event and delivery");
    next(error);
  }
};

export const createReplayDeliveryController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { tenantId } = req.principle;
    const { id } = req.params;

    const result = await createReplayDeliveryService(tenantId! , String(id));

    req.log.info({ result : result.id } , "Success!");

    return res.status(200).json({
      success : true ,
      data : result
    })
  } catch (error) {
    req.log.error({ error }, "Error creating replay delivery");
    next(error);
  }
};
