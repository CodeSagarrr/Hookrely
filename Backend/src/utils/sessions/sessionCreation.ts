import type { Request } from "express";

export const regenerateSession = async(req : Request): Promise<void> => {
    return await new Promise<void>((resolve , reject) => {
        req.session.regenerate((err) => {
            if(err) return reject(err);
            resolve()
        })
    })
}

export const saveSession = async(req : Request): Promise<void> => {
    return await new Promise<void>((resolve , reject) => {
        req.session.save((err) => {
            if(err) return reject(err);
            resolve()
        })
    })
}

export const destroySession = async(req : Request): Promise<void> => {
    return await new Promise<void>((resolve , reject) => {
        req.session.destroy((err) => {
            if(err) return reject(err);
            resolve()
        })
    })
}