import type { Request, Response , NextFunction } from "express";
import { createEndpointService, getEndpointByIdService, getEndpointsService, rotatingSecretService, updateEndpointService } from "../../services/endpoints/endpoint.service.js";

export const createEndpointController = async(req : Request , res : Response , next : NextFunction ) => {
    try {
        const { tenantId } = req.principle;
        const { url , description } = req.body;

        const result = await createEndpointService(tenantId! , { url , description});
        req.log.info({ result : result } , "Endpoint created successfully");

        return res.status(201).json({
            success : true,
            data : result
        })
    } catch (error) {
        req.log.error({ error } , "Endpoint controller error occured!");
        next(error)
    }
}

export const getEndpointsController = async(req : Request , res : Response , next : NextFunction ) => {
    try {
        const { tenantId } = req.principle;

        const result = await getEndpointsService(tenantId!);
        req.log.info({ result : result } , "Success");

        return res.status(201).json({
            success : true,
            data : result
        })
    } catch (error) {
        req.log.error({ error } , "Endpoint controller error occured!");
        next(error)
    }
}

export const getEndpointByIdController = async(req : Request , res : Response , next : NextFunction ) => {
    try {
        const { tenantId } = req.principle;
        const { id } = req.params;

        const result = await getEndpointByIdService(tenantId! , String(id));
        req.log.info({ result : result.id } , "Success");

        return res.status(201).json({
            success : true,
            data : result
        })
    } catch (error) {
        req.log.error({ error } , "Endpoint controller error occured!");
        next(error)
    }
}

export const updateEndpointController = async(req : Request , res : Response , next : NextFunction ) => {
    try {
        const { tenantId } = req.principle;
        const { id } = req.params;
        const payLoad = req.body;

        const result = await updateEndpointService(tenantId! , String(id) , payLoad);
        req.log.info({ result : result } , "Success");

        return res.status(201).json({
            success : true,
            data : result
        })
    } catch (error) {
        req.log.error({ error } , "Endpoint controller error occured!");
        next(error)
    }
}


export const rotatingSecretController = async(req : Request , res : Response , next : NextFunction ) => {
    try {
        const { tenantId } = req.principle;
        const { id } = req.params;

        const result = await rotatingSecretService(tenantId! , String(id));
        req.log.info({ result : result } , "Success");

        return res.status(201).json({
            success : true,
            data : result
        })
    } catch (error) {
        req.log.error({ error } , "Endpoint controller error occured!");
        next(error)
    }
}