import crypto from "crypto";
export const generateApiKey = () => {
    // generate original key
    const randomString = crypto.randomBytes(32).toString("hex");
    const key = `hr_test_${randomString}`;
    // generate key prefix and hash
    const key_prefix = key.slice(0, 16);
    const key_hash = crypto.createHash("sha256").update(randomString).digest("hex");
    return {
        key,
        key_prefix,
        key_hash
    };
};
//# sourceMappingURL=generateApiKey.js.map