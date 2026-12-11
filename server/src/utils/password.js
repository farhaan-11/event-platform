
import { scrypt, randomBytes, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";


const scryptAsync = promisify(scrypt);

const SALT_BYTES = 16;
const KEY_LENGTH = 64;

// returns "salt:hash", stored as passwordHash
// A new random salt per password means two equal passwords get different hashes.
export async function hashPassword(password) {
  const salt = randomBytes(SALT_BYTES).toString("hex");
  const derivedKey = await scryptAsync(password, salt, KEY_LENGTH);
  return `${salt}:${derivedKey.toString("hex")}`;
}

// Returns true if the password matches the stored "salt:hash".
export async function verifyPassword(password, storedHash) {
  const parts = storedHash.split(":");
  if (parts.length !== 2) {
    return false;
  }

  const salt = parts[0];
  const storedKey = Buffer.from(parts[1], "hex");
  if (storedKey.length !== KEY_LENGTH) {
    return false;
  }

  const derivedKey = await scryptAsync(password, salt, KEY_LENGTH);

  // timingSafeEqual always takes the same time. "===" stops at the first
  // different character, and that time gap can leak hints to an attacker.
  return timingSafeEqual(derivedKey, storedKey);
}
