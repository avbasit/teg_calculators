/** Verifies a password against the CRM's argon2id hash (argon2-cffi format, PHC string). */
import { hash, verify } from "@node-rs/argon2";

// argon2-cffi defaults, so a missing user costs the same time as a real check.
const CRM_PARAMS = { memoryCost: 65536, timeCost: 3, parallelism: 4 };
let dummyHash: Promise<string> | null = null;

export async function checkPassword(password: string, storedHash: string | null): Promise<boolean> {
  const target = storedHash ?? (await (dummyHash ??= hash("teg-calculators-timing-equaliser", CRM_PARAMS)));
  try {
    return (await verify(target, password)) && storedHash !== null;
  } catch {
    return false; // malformed hash
  }
}
