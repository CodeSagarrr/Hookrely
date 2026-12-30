import crypto from "crypto";
import dotenv from "dotenv"

dotenv.config();

interface EncryptedPayload {
  iv: string;
  encryptedData: string;
  authTag: string;
}

const ALGORITHM = "aes-256-gcm";
const encryptionKeyHex =
  process.env.ENCRYPTION_KEY ||
  "9cc05d3f0a0cb6648990253111c1554d3883e95c71810769738d2c89260bc450";

if (!/^[\da-f]{64}$/i.test(encryptionKeyHex)) {
  throw new Error("ENCRYPTION_KEY must be exactly 64 hexadecimal characters");
}

export const ENCRYPTION_KEY_BYTES = Buffer.from(encryptionKeyHex, "hex");

// Enctyption
export const encryptSecret = (text: string, key: Buffer): EncryptedPayload => {
  const IV = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, key, IV);
  let encrypted = cipher.update(text, "utf-8", "hex");
  encrypted += cipher.final("hex");

  const authTag = cipher.getAuthTag().toString("hex");

  return {
    iv: IV.toString("hex"),
    encryptedData: encrypted,
    authTag: authTag,
  };
};

// // Decryption
export const decryptSecret = (payLoad: EncryptedPayload, key: Buffer): string => {
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    key,
    Buffer.from(payLoad.iv, "hex"),
  );
  decipher.setAuthTag(Buffer.from(payLoad.authTag, "hex"));
  let decrypted = decipher.update(payLoad.encryptedData, "hex", "utf-8");
  decrypted += decipher.final("utf-8");
  return decrypted;
};


// Signing secret generation + whsec_ prefix
export const generateSigningSecret = () => {
  const signin_key = crypto.randomBytes(32).toString('hex');

  const key_prefix = `whsec_${signin_key}`;

  const encrypted_key = encryptSecret(signin_key, ENCRYPTION_KEY_BYTES);

  return {
    key: signin_key,
    enc_key: encrypted_key,
    key_prefix : key_prefix
  };
};

