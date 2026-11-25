import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { Buffer } from "node:buffer";

const SALT_LENGTH = 16;
const KEY_LENGTH = 32;

const SCRYPT_OPTIONS = {
    N: 16384,
    r: 8,
    p: 5,
    maxmem: 32 * 1024 * 1024,
};

function deriveKey(password: string, salt: Buffer): Promise<Buffer> {
    return new Promise((resolve, reject) => {
        scrypt(password, salt, KEY_LENGTH, SCRYPT_OPTIONS, (error, key) => {
            if (error) {
                reject(error);
                return;
            }

            resolve(key);
        });
    });
}

export async function hashPassword(password: string): Promise<string> {
    const salt = randomBytes(SALT_LENGTH);
    const hash = await deriveKey(password, salt);

    return `scrypt$v1$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export async function verifyPassword(
    password: string,
    storedHash: string
): Promise<boolean> {
    const parts = storedHash.split("$");

    if (parts.length !== 4) {
        return false;
    }

    const [algorithm, version, saltHex, hashHex] = parts;

    if (
        algorithm !== "scrypt" ||
        version !== "v1" ||
        !/^[a-f0-9]{32}$/.test(saltHex) ||
        !/^[a-f0-9]{64}$/.test(hashHex)
    ) {
        return false;
    }

    const salt = Buffer.from(saltHex, "hex");
    const storedKey = Buffer.from(hashHex, "hex");
    const derivedKey = await deriveKey(password, salt);

    return timingSafeEqual(storedKey, derivedKey);
}