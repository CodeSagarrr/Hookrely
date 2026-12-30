interface EncryptedPayload {
    iv: string;
    encryptedData: string;
    authTag: string;
}
export declare const encryptSecret: (text: string, key: Buffer) => EncryptedPayload;
export declare const decryptSecret: (payLoad: EncryptedPayload, key: Buffer) => string;
export declare const generateSigningSecret: () => {
    key: string;
    enc_key: EncryptedPayload;
    key_prefix: string;
};
export {};
//# sourceMappingURL=aes-256-gcm.d.ts.map