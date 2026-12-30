import { BlockList, isIP } from "node:net";
// 2. Register blocked IP subnets
const blockList = new BlockList();
const blockedRanges = [
    // IPv4
    "0.0.0.0/8",
    "127.0.0.0/8",
    "10.0.0.0/8",
    "172.16.0.0/12",
    "192.168.0.0/16",
    "169.254.0.0/16",
    "100.64.0.0/10",
    "224.0.0.0/4",
    "240.0.0.0/4",
    // IPv6
    "::1/128",
    "::/128",
    "fc00::/7",
    "fe80::/10",
    "ff00::/8",
];
// Register each subnet once when this module loads.
for (const range of blockedRanges) {
    const [network, prefix] = range.split("/");
    const version = isIP(network);
    if (version === 0) {
        throw new Error(`Invalid blocked subnet configuration: ${range}`);
    }
    blockList.addSubnet(network, Number(prefix), version === 4 ? "ipv4" : "ipv6");
}
// 3. Convert IPv4-mapped IPv6 into its IPv4 address
const normalizeIPv4Mapped = (ip) => {
    if (isIP(ip) !== 6) {
        return null;
    }
    let address = ip.toLowerCase();
    // Convert an embedded dotted-decimal IPv4 tail
    // into its two hexadecimal IPv6 groups.
    if (address.includes(".")) {
        const lastColon = address.lastIndexOf(":");
        const ipv4Part = address.slice(lastColon + 1);
        if (isIP(ipv4Part) !== 4) {
            return null;
        }
        const octets = ipv4Part.split(".").map(Number);
        const firstGroup = ((octets[0] << 8) | octets[1]).toString(16);
        const secondGroup = ((octets[2] << 8) | octets[3]).toString(16);
        address =
            address.slice(0, lastColon + 1) +
                firstGroup +
                ":" +
                secondGroup;
    }
    // Expand compressed IPv6 notation.
    const halves = address.split("::");
    if (halves.length > 2) {
        return null;
    }
    const left = halves[0] ? halves[0].split(":") : [];
    const right = halves[1] ? halves[1].split(":") : [];
    const missingGroups = 8 - left.length - right.length;
    if ((halves.length === 1 && missingGroups !== 0) ||
        (halves.length === 2 && missingGroups < 1)) {
        return null;
    }
    const groups = [
        ...left,
        ...Array(missingGroups).fill("0"),
        ...right,
    ];
    // An IPv4-mapped IPv6 address has:
    // 0:0:0:0:0:ffff:XXXX:XXXX
    const isMapped = groups.length === 8 &&
        groups.slice(0, 5).every((group) => parseInt(group, 16) === 0) &&
        groups[5] === "ffff";
    if (!isMapped) {
        return null;
    }
    // Convert the last two 16-bit groups into four bytes.
    const lastTwoGroups = groups.slice(6);
    const bytes = lastTwoGroups.flatMap((group) => {
        const padded = group.padStart(4, "0");
        return [
            parseInt(padded.slice(0, 2), 16),
            parseInt(padded.slice(2, 4), 16),
        ];
    });
    return bytes.join(".");
};
// 4. Check whether an IP belongs to a blocked subnet
export const isBlockedAddress = (ip, allowPrivateTargets = false) => {
    const version = isIP(ip);
    // Invalid input is not a valid blocked IP address.
    if (version === 0) {
        return false;
    }
    // Local-development override disables range blocking.
    if (allowPrivateTargets) {
        return false;
    }
    // Normalize IPv4-mapped IPv6 before checking.
    const mappedIPv4 = normalizeIPv4Mapped(ip);
    const addressToCheck = mappedIPv4 ?? ip;
    const normalizedVersion = isIP(addressToCheck);
    return blockList.check(addressToCheck, normalizedVersion === 4 ? "ipv4" : "ipv6");
};
// 5. Validate webhook endpoint URL
const allowedPorts = new Set(["80", "443", "8080", "8443"]);
export const validateEndpointUrl = (input, options = {}) => {
    const { allowHttpTargets = false, allowPrivateTargets = false, } = options;
    // Rule 1: Maximum URL length.
    if (input.length > 2048) {
        return {
            valid: false,
            reason: "URL exceeds 2048 characters",
        };
    }
    // Parse URL.
    let parsedUrl;
    try {
        parsedUrl = new URL(input);
    }
    catch {
        return {
            valid: false,
            reason: "Invalid URL",
        };
    }
    // Rule 2: HTTPS required by default.
    const protocol = parsedUrl.protocol;
    if (protocol !== "https:" &&
        !(protocol === "http:" && allowHttpTargets)) {
        return {
            valid: false,
            reason: "Only HTTPS URLs are allowed",
        };
    }
    // Rule 3: Reject username and password.
    if (parsedUrl.username || parsedUrl.password) {
        return {
            valid: false,
            reason: "URL credentials are not allowed",
        };
    }
    // Rule 4: Restrict ports unless private targets are enabled.
    if (!allowPrivateTargets) {
        const effectivePort = parsedUrl.port || (protocol === "https:" ? "443" : "80");
        if (!allowedPorts.has(effectivePort)) {
            return {
                valid: false,
                reason: "URL port is not allowed",
            };
        }
    }
    // Normalize hostname for local hostname checks.
    const hostname = parsedUrl.hostname
        .toLowerCase()
        .replace(/\.$/, "")
        .replace(/^\[|\]$/g, "");
    // Rule 5: Reject local hostnames.
    const blockedHostnames = [
        "localhost",
        ".local",
        ".internal",
        ".localdomain",
    ];
    const isLocalHostname = blockedHostnames.some((blocked) => {
        if (blocked === "localhost") {
            return hostname === blocked;
        }
        return hostname.endsWith(blocked);
    });
    if (isLocalHostname) {
        return {
            valid: false,
            reason: "Local hostnames are not allowed",
        };
    }
    // Rule 6: If hostname is an IP literal, check it.
    const ipVersion = isIP(hostname);
    if (ipVersion !== 0 &&
        isBlockedAddress(hostname, allowPrivateTargets)) {
        return {
            valid: false,
            reason: "Private or reserved IP addresses are not allowed",
        };
    }
    return {
        valid: true,
        url: parsedUrl,
    };
};
//# sourceMappingURL=url-safety.js.map