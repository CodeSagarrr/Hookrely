import type { Request, Response, NextFunction } from "express";
import {
  getFilterDeliveriesService,
  getOneDeliveryService,
} from "../../services/deliveries/deliveries.service.js";

export const getFilterDeliveriesController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { tenantId } = req.principle;
    const filters = req.body?.filters;

    const result = await getFilterDeliveriesService(tenantId!, filters);

    req.log.info({ id: result[0].delivery_id }, "Success");

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    req.log.error({ error: error.message }, "Error occured in controller!");
    next(error);
  }
};

export const getOneDeliveryController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { tenantId } = req.principle;
    const delivery_id = req.params.id;

    const result = await getOneDeliveryService(tenantId!, String(delivery_id));

    req.log.info({ id: result.delivery_id }, "Success");

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    req.log.error({ error: error.message }, "Internal server error");
    next(error);
  }
};
