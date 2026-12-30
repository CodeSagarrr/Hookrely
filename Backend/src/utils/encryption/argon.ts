import aragon from "argon2";

export async function hashMaker(value : string): Promise<string>{
    return await aragon.hash(value);
}

export async function comparePassword(password : string , existPassword : string): Promise<boolean>{
    return await aragon.verify(existPassword , password);
}