import { hash as argonHash, verify as argonVerify } from "@node-rs/argon2";
import { createHash, randomUUID } from "node:crypto";

export async function hashPassword(password: string) {
  return argonHash(password, {
    memoryCost: 19456,
    timeCost: 2,
    outputLen: 32,
    parallelism: 1
  });
}

export async function verifyPassword(hash: string, password: string) {
  return argonVerify(hash, password);
}

export function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function publicToken(prefix: string) {
  return `${prefix}_${randomUUID().replaceAll("-", "")}`;
}

