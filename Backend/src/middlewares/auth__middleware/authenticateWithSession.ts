import type { NextFunction, Request, Response } from "express";
import { findUserById } from "../../repositories/auth/auth.js";

export const authenticateSession = async(req : Request , res : Response , next : NextFunction) => {
     try {
        const userId = req.session.userId;
    
        if (!userId) {
          return res.status(401).json({
            success: false,
            message: "Unauthorized",
          });
        }
    
        const user = await findUserById(userId!);
        if (!user) {
          return res.status(401).json({
            success: false,
            message: "Unauthorized",
          });
        };
    
        req.principle = {
            userId : user.id,
            tenantId : user.tenant_id,
            authMethod : "session"
        }
    
        return next()
      } catch (error) {
         next(error);
      }
}