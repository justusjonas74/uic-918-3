import { createPublicKey, type KeyObject, verify, X509Certificate } from 'node:crypto';
import type { BarcodeHeader, ParsedUIC918Barcode } from './barcode-data.js';
import { getCertByID, type Key } from './get_certs.js';

export function mapSignatureAlgorithm(alg: string): string {
  if (!alg) {
    return 'SHA1withDSA';
  }

  const normalized = alg.toLowerCase().replace(/\s+/g, '');

  if (normalized.includes('ecdsa')) {
    if (normalized.includes('sha256')) return 'SHA256withECDSA';
    if (normalized.includes('sha384')) return 'SHA384withECDSA';
    if (normalized.includes('sha512')) return 'SHA512withECDSA';
    if (normalized.includes('sha224')) return 'SHA224withECDSA';
    if (normalized.includes('sha1')) return 'SHA1withECDSA';
    return 'SHA256withECDSA';
  }

  if (normalized.includes('rsa')) {
    if (normalized.includes('sha256')) return 'SHA256withRSA';
    if (normalized.includes('sha384')) return 'SHA384withRSA';
    if (normalized.includes('sha512')) return 'SHA512withRSA';
    if (normalized.includes('sha224')) return 'SHA224withRSA';
    if (normalized.includes('sha1')) return 'SHA1withRSA';
    return 'SHA256withRSA';
  }

  if (normalized.includes('sha256')) {
    return 'SHA256withDSA';
  }
  if (normalized.includes('sha224')) {
    return 'SHA224withDSA';
  }
  if (normalized.includes('sha1') || normalized.includes('dsa')) {
    return 'SHA1withDSA';
  }

  return 'SHA1withDSA';
}

/**
 * Extracts the Node.js crypto hash digest name from a mapped Java-style signature algorithm.
 */
export function getHashAlgorithm(mappedAlg: string): string {
  const upper = mappedAlg.toUpperCase();
  if (upper.startsWith('SHA224')) return 'sha224';
  if (upper.startsWith('SHA256')) return 'sha256';
  if (upper.startsWith('SHA384')) return 'sha384';
  if (upper.startsWith('SHA512')) return 'sha512';
  return 'sha1';
}

/**
 * Normalizes a UIC-918.3 signature into valid ASN.1 DER without trailing zero padding.
 */
export function ensureDerSignature(sigHex: string): string {
  if (sigHex.startsWith('30')) {
    // Trim trailing 0x00 padding from fixed-length (50/64 byte) UIC barcode signature fields.
    const buf = Buffer.from(sigHex, 'hex');
    if (buf.length >= 2) {
      const lenByte = buf[1];
      let contentLen = lenByte;
      let headerLen = 2;
      if (lenByte & 0x80) {
        const numLenBytes = lenByte & 0x7f;
        if (numLenBytes > 0 && buf.length >= 2 + numLenBytes) {
          contentLen = 0;
          for (let i = 0; i < numLenBytes; i++) {
            contentLen = (contentLen << 8) | buf[2 + i];
          }
          headerLen = 2 + numLenBytes;
        }
      }
      const derTotalLen = headerLen + contentLen;
      if (derTotalLen > 0 && derTotalLen <= buf.length) {
        return buf.subarray(0, derTotalLen).toString('hex');
      }
    }
    return sigHex;
  }

  const rawSig = Buffer.from(sigHex, 'hex');
  const halfLen = rawSig.length / 2;
  const r = rawSig.subarray(0, halfLen);
  const s = rawSig.subarray(halfLen);

  function encodeInteger(bytes: Buffer): Buffer {
    let start = 0;
    while (start < bytes.length - 1 && bytes[start] === 0) {
      start++;
    }
    let val = bytes.subarray(start);
    if (val[0] >= 0x80) {
      val = Buffer.concat([Buffer.from([0x00]), val]);
    }
    return Buffer.concat([Buffer.from([0x02, val.length]), val]);
  }

  const rDer = encodeInteger(r);
  const sDer = encodeInteger(s);

  const derBuffer = Buffer.concat([Buffer.from([0x30, rDer.length + sDer.length]), rDer, sDer]);

  return derBuffer.toString('hex');
}

/**
 * Extracts a KeyObject from a base64-encoded X.509 certificate or SPKI public key.
 */
export function extractPublicKey(base64Key: string): KeyObject {
  const cleanKey = base64Key.replace(/\s+/g, '');
  try {
    const certPem = `-----BEGIN CERTIFICATE-----\n${cleanKey}\n-----END CERTIFICATE-----\n`;
    return new X509Certificate(certPem).publicKey;
  } catch {
    const spkiPem = `-----BEGIN PUBLIC KEY-----\n${cleanKey}\n-----END PUBLIC KEY-----\n`;
    return createPublicKey(spkiPem);
  }
}

/**
 * Verifies a signature against a raw ticket payload using Node's native crypto.
 */
export function verifySignature(
  publicKey: KeyObject,
  signature: Buffer,
  message: Buffer,
  hashAlgorithm: string
): boolean {
  return verify(hashAlgorithm, message, publicKey, signature);
}

async function getCertByHeader(header: BarcodeHeader): Promise<Key | undefined> {
  const orgId = parseInt(header.rics.toString(), 10);
  const keyId = String(Number(header.key_id.toString()));
  const cert = await getCertByID(orgId, keyId);
  return cert;
}

export enum TicketSignatureVerficationStatus {
  VALID = 'VALID',
  INVALID = 'INVALID',
  NOPUBLICKEY = 'Public Key not found'
}

export const verifyTicket = async (ticket: ParsedUIC918Barcode): Promise<TicketSignatureVerficationStatus> => {
  const cert = await getCertByHeader(ticket.header);
  if (!cert) {
    console.log("No certificate found. Signature couldn't been proofed.");
    return TicketSignatureVerficationStatus.NOPUBLICKEY;
  }

  const rawKey = Array.isArray(cert.publicKey) ? cert.publicKey[0] : String(cert.publicKey);
  const publicKey = extractPublicKey(rawKey);

  const alg =
    cert.signatureAlgorithm && cert.signatureAlgorithm.length > 0
      ? mapSignatureAlgorithm(cert.signatureAlgorithm[0])
      : 'SHA1withDSA';
  const hashAlg = getHashAlgorithm(alg);

  const signatureBuffer =
    publicKey.asymmetricKeyType === 'rsa'
      ? ticket.signature
      : Buffer.from(ensureDerSignature(ticket.signature.toString('hex')), 'hex');

  const isSignatureValid = verifySignature(publicKey, signatureBuffer, ticket.ticketDataRaw, hashAlg);

  return isSignatureValid ? TicketSignatureVerficationStatus.VALID : TicketSignatureVerficationStatus.INVALID;
};
