import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const scrypt = promisify(scryptCallback) as (password: string, salt: Buffer, keylen: number, options: { N: number; r: number; p: number; maxmem: number }) => Promise<Buffer>

// scrypt with N=2^15, r=8, p=1: memory-hard, about 32 MiB and tens of milliseconds per hash.
const Params = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }
const KeyLength = 32

/** Stored as "scrypt$N$r$p$salt$hash" (base64), so the cost can be raised later without breaking old hashes. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  const hash = await scrypt(password.normalize('NFKC'), salt, KeyLength, Params)
  return ['scrypt', Params.N, Params.r, Params.p, salt.toString('base64'), hash.toString('base64')].join('$')
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$')
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false
  const [, n, r, p, saltText, hashText] = parts
  const expected = Buffer.from(hashText, 'base64')
  const actual = await scrypt(password.normalize('NFKC'), Buffer.from(saltText, 'base64'), expected.length,
    { N: Number(n), r: Number(r), p: Number(p), maxmem: Params.maxmem })
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}

/** A new random security stamp. Changing it invalidates every outstanding reset link. */
export const newSecurityStamp = () => randomBytes(16).toString('hex').toUpperCase()
