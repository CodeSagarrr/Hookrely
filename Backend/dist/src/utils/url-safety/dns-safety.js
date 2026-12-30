import dns from "node:dns/promises";
import { isBlockedAddress } from "../url-safety/url-safety.js";
// DNS validation
export const dnsValidation = async (hostname) => {
    let records;
    try {
        records = await dns.lookup(hostname, { all: true });
    }
    catch (err) {
        throw new Error(`DNS resolution failed for ${hostname}: ${err.code || err.message}`);
    }
    if (!records || records.length === 0) {
        throw new Error(`No IP addresses resolved for ${hostname}`);
    }
    for (const record of records) {
        if (isBlockedAddress(record.address)) {
            throw new Error(`Blocked IP address detected (${record.address}) for ${hostname}`);
        }
    }
    return records;
};
//# sourceMappingURL=dns-safety.js.map