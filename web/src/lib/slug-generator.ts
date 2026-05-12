import crypto from 'crypto'

const SLUG_LENGTH = 8
const SLUG_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'

export function generateSlug(): string {
  let result = ''
  const bytes = crypto.randomBytes(SLUG_LENGTH)
  for (let i = 0; i < SLUG_LENGTH; i++) {
    result += SLUG_ALPHABET[bytes[i] % SLUG_ALPHABET.length]
  }
  return result
}