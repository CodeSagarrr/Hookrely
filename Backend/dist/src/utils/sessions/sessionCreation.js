export const regenerateSession = async (req) => {
    return await new Promise((resolve, reject) => {
        req.session.regenerate((err) => {
            if (err)
                return reject(err);
            resolve();
        });
    });
};
export const saveSession = async (req) => {
    return await new Promise((resolve, reject) => {
        req.session.save((err) => {
            if (err)
                return reject(err);
            resolve();
        });
    });
};
//# sourceMappingURL=sessionCreation.js.map