/**
 * Normalizes a raw hex string (optional 0x prefix, whitespace/colon/dash delimiters)
 * or binary Buffer/Uint8Array into a non-empty Buffer.
 */
export function parseHexInput(input: string | Buffer | Uint8Array): Buffer {
  if (Buffer.isBuffer(input)) {
    if (input.length === 0) {
      throw new Error('Hex input buffer must not be empty.');
    }
    return input;
  }

  if (input instanceof Uint8Array) {
    if (input.byteLength === 0) {
      throw new Error('Hex input buffer must not be empty.');
    }
    return Buffer.from(input);
  }

  if (typeof input === 'string') {
    const trimmed = input.trim().replace(/^0x/i, '');
    const cleanHex = trimmed.replace(/[\s:-]/g, '');

    if (cleanHex.length === 0) {
      throw new Error('Hex input string must not be empty.');
    }
    if (cleanHex.length % 2 !== 0) {
      throw new Error('Invalid hex string: length must be even.');
    }
    if (!/^[0-9a-fA-F]+$/.test(cleanHex)) {
      throw new Error('Invalid hex string: contains non-hexadecimal characters.');
    }

    return Buffer.from(cleanHex, 'hex');
  }

  throw new Error('Input must be a hex string, Buffer, or Uint8Array.');
}
