import crypto from 'node:crypto'

const SLUG_LENGTH = 8
const SLUG_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
const SLUG_ALPHABET_LENGTH = SLUG_ALPHABET.length
const MAX_BYTE = 256 - (256 % SLUG_ALPHABET_LENGTH)

export function generateSlug(): string {
  let result = ''
  const bytes = crypto.randomBytes(SLUG_LENGTH * 2)

  let byteIndex = 0
  for (let i = 0; i < SLUG_LENGTH; i++) {
    let byte = bytes[byteIndex]
    while (byte >= MAX_BYTE) {
      byteIndex++
      if (byteIndex >= bytes.length) {
        const extraBytes = crypto.randomBytes(SLUG_LENGTH)
        for (let j = 0; j < extraBytes.length && byteIndex >= bytes.length; j++) {
          bytes[byteIndex] = extraBytes[j]
          byteIndex++
        }
        byteIndex = bytes.length - SLUG_LENGTH + i
      }
      byte = bytes[byteIndex]
    }
    result += SLUG_ALPHABET[byte % SLUG_ALPHABET_LENGTH]
    byteIndex++
  }

  return result
}