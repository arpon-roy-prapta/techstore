// Password hashing with bcrypt. We only ever store the hash, never the password.
// Cost 12 = 2^12 rounds: slow enough to make guessing expensive, fast enough for login.
import bcrypt from "bcryptjs";

const SALT_ROUNDS = 12;

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export function checkPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}
