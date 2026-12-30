import aragon from "argon2";
export async function hashMaker(value) {
    return await aragon.hash(value);
}
export async function comparePassword(password, existPassword) {
    return await aragon.verify(existPassword, password);
}
//# sourceMappingURL=argon.js.map