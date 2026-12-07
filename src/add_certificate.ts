import { X509Certificate } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const keysJsonPath = join(__dirname, '../keys.json');

const OID_TO_SIG_ALG: Record<string, string> = {
  '1.2.840.10040.4.3': 'SHA1withDSA',
  '2.16.840.1.101.3.4.3.1': 'SHA224withDSA',
  '2.16.840.1.101.3.4.3.2': 'SHA256withDSA',
  '1.2.840.10045.4.1': 'SHA1withECDSA',
  '1.2.840.10045.4.3.1': 'SHA224withECDSA',
  '1.2.840.10045.4.3.2': 'SHA256withECDSA',
  '1.2.840.10045.4.3.3': 'SHA384withECDSA',
  '1.2.840.10045.4.3.4': 'SHA512withECDSA',
  '1.2.840.113549.1.1.5': 'SHA1withRSA',
  '1.2.840.113549.1.1.14': 'SHA224withRSA',
  '1.2.840.113549.1.1.11': 'SHA256withRSA',
  '1.2.840.113549.1.1.12': 'SHA384withRSA',
  '1.2.840.113549.1.1.13': 'SHA512withRSA'
};

interface SubjectAttribute {
  type: string;
  value: string;
}

interface DerElement {
  tag: number;
  valueStart: number;
  valueEnd: number;
  nextOffset: number;
}

function readDerElement(buf: Buffer, offset: number): DerElement {
  const tag = buf[offset];
  let len = buf[offset + 1];
  let headerLen = 2;
  if (len & 0x80) {
    const numBytes = len & 0x7f;
    len = 0;
    for (let i = 0; i < numBytes; i++) {
      len = (len << 8) | buf[offset + 2 + i];
    }
    headerLen = 2 + numBytes;
  }
  const valueStart = offset + headerLen;
  const valueEnd = valueStart + len;
  return { tag, valueStart, valueEnd, nextOffset: valueEnd };
}

function decodeOid(buf: Buffer): string {
  if (buf.length === 0) return '';
  const parts = [Math.floor(buf[0] / 40), buf[0] % 40];
  let val = 0;
  for (let i = 1; i < buf.length; i++) {
    val = (val << 7) | (buf[i] & 0x7f);
    if ((buf[i] & 0x80) === 0) {
      parts.push(val);
      val = 0;
    }
  }
  return parts.join('.');
}

/**
 * Reads the certificate's outer signatureAlgorithm OID from its DER encoding.
 */
function getSignatureAlgorithmFromDer(raw: Buffer): string {
  const outer = readDerElement(raw, 0);
  const tbs = readDerElement(raw, outer.valueStart);
  const sigAlgSeq = readDerElement(raw, tbs.nextOffset);
  const oidEl = readDerElement(raw, sigAlgSeq.valueStart);
  if (oidEl.tag !== 0x06) {
    return '';
  }
  const oid = decodeOid(raw.subarray(oidEl.valueStart, oidEl.valueEnd));
  return OID_TO_SIG_ALG[oid] || oid;
}

function parseSubjectAttributes(subject: string): SubjectAttribute[] {
  const attrs: SubjectAttribute[] = [];
  for (const line of subject.split('\n')) {
    const eqIndex = line.indexOf('=');
    if (eqIndex >= 0) {
      attrs.push({
        type: line.slice(0, eqIndex),
        value: line.slice(eqIndex + 1)
      });
    }
  }
  return attrs;
}

function getSubjectAttribute(attrs: SubjectAttribute[], typeName: string): string | undefined {
  return attrs.find((attr) => attr.type === typeName)?.value;
}

function formatCertDate(dateStr: string): string {
  const d = new Date(dateStr);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
}

export function addCertificate(input: string | Buffer | Array<string | Buffer>, customKeysPath?: string): number {
  const targetPath = customKeysPath || keysJsonPath;
  const inputs = Array.isArray(input) ? input : [input];
  const pemContents: { content: string; filePath?: string }[] = [];

  for (const item of inputs) {
    if (Buffer.isBuffer(item)) {
      pemContents.push({ content: item.toString('utf8') });
    } else if (typeof item === 'string') {
      const trimmed = item.trim();
      if (trimmed.startsWith('-----BEGIN CERTIFICATE-----')) {
        pemContents.push({ content: trimmed });
      } else {
        const resolvedPath = resolve(item);
        if (!existsSync(resolvedPath)) {
          throw new Error(`Path does not exist: ${item}`);
        }
        const stats = statSync(resolvedPath);
        if (stats.isDirectory()) {
          const files = readdirSync(resolvedPath);
          for (const file of files) {
            if (file.endsWith('.pem')) {
              const fullFilePath = join(resolvedPath, file);
              const fileContent = readFileSync(fullFilePath, 'utf8');
              pemContents.push({ content: fileContent, filePath: fullFilePath });
            }
          }
        } else {
          const fileContent = readFileSync(resolvedPath, 'utf8');
          pemContents.push({ content: fileContent, filePath: resolvedPath });
        }
      }
    } else {
      throw new Error('Invalid input type: expected string, Buffer, or array thereof.');
    }
  }

  if (pemContents.length === 0) {
    throw new Error('No certificates found to add.');
  }

  let keysData: any = { keys: { key: [] } };
  if (existsSync(targetPath)) {
    try {
      keysData = JSON.parse(readFileSync(targetPath, 'utf8'));
    } catch (e: any) {
      throw new Error(`Failed to parse keys.json: ${e.message}`);
    }
  }

  if (!keysData.keys || !Array.isArray(keysData.keys.key)) {
    keysData.keys = { key: [] };
  }

  const addedKeys: any[] = [];
  const errors: { file?: string; message: string }[] = [];

  for (const pemObj of pemContents) {
    try {
      const pemStr = pemObj.content.trim();
      if (!pemStr.includes('-----BEGIN CERTIFICATE-----') || !pemStr.includes('-----END CERTIFICATE-----')) {
        throw new Error('Invalid certificate: missing PEM headers');
      }

      let cert: X509Certificate;
      try {
        cert = new X509Certificate(pemStr);
      } catch (e: any) {
        throw new Error(`Invalid certificate: failed to parse PEM. ${e.message}`);
      }

      const publicKeyBase64 = pemStr
        .replace(/-----BEGIN CERTIFICATE-----/, '')
        .replace(/-----END CERTIFICATE-----/, '')
        .replace(/\s+/g, '');

      let rics: string | undefined;
      let keyId: string | undefined;

      const subjectAttrs = parseSubjectAttributes(cert.subject);
      for (const attr of subjectAttrs) {
        const ricsMatch = attr.value.match(/RICS:(\d+)/i);
        if (ricsMatch) {
          rics = ricsMatch[1];
        }
        const keyIdMatch = attr.value.match(/KeyId:([A-Za-z0-9]+)/i);
        if (keyIdMatch) {
          keyId = keyIdMatch[1];
        }
      }

      if (pemObj.filePath) {
        const filename = basename(pemObj.filePath, '.pem');
        if (filename.length === 9) {
          const fileRics = filename.slice(0, 4);
          const fileKeyId = filename.slice(4);
          if (/^\d+$/.test(fileRics)) {
            if (!rics) {
              rics = fileRics;
            }
            if (!keyId) {
              keyId = fileKeyId;
            }
          }
        }
      }

      if (!rics || !keyId) {
        throw new Error(
          `Failed to determine RICS code and/or Key ID for certificate. Please ensure the certificate embeds RICS/KeyId or the filename follows the 9-character naming convention (e.g. 008000201.pem).`
        );
      }

      const finalRics = /^\d+$/.test(rics) ? String(parseInt(rics, 10)) : rics;
      const finalKeyId = /^\d+$/.test(keyId) ? String(parseInt(keyId, 10)) : keyId;

      const isDuplicateInJSON = keysData.keys.key.some((k: any) => {
        const hasSameRicsAndId = k.issuerCode.includes(finalRics) && k.id.includes(finalKeyId);
        const hasSamePubKey = k.publicKey.includes(publicKeyBase64);
        return hasSameRicsAndId || hasSamePubKey;
      });

      const isDuplicateInBatch = addedKeys.some((k: any) => {
        const hasSameRicsAndId = k.issuerCode.includes(finalRics) && k.id.includes(finalKeyId);
        const hasSamePubKey = k.publicKey.includes(publicKeyBase64);
        return hasSameRicsAndId || hasSamePubKey;
      });

      if (isDuplicateInJSON || isDuplicateInBatch) {
        throw new Error(`Certificate with RICS ${finalRics} and Key ID ${finalKeyId} already exists in keys.json.`);
      }

      const startDate = formatCertDate(cert.validFrom);
      const endDate = formatCertDate(cert.validTo);

      const o = getSubjectAttribute(subjectAttrs, 'O');
      const cn = getSubjectAttribute(subjectAttrs, 'CN');
      const issuerName = o || cn || 'Custom Issuer';

      const sigAlg = getSignatureAlgorithmFromDer(cert.raw);

      const newKey = {
        issuerName: [issuerName],
        issuerCode: [finalRics],
        versionType: ['FCB'],
        signatureAlgorithm: [sigAlg],
        id: [finalKeyId],
        publicKey: [publicKeyBase64],
        barcodeVersion: ['3'],
        startDate: [startDate],
        endDate: [endDate],
        barcodeXsd: [''],
        allowedProductOwnerCodes: [] as any[],
        keyForged: [''],
        commentForEncryptionType: [''],
        isCustom: [true]
      };

      addedKeys.push(newKey);
    } catch (e: any) {
      errors.push({
        file: pemObj.filePath,
        message: e.message
      });
    }
  }

  if (addedKeys.length > 0) {
    keysData.keys.key = [...keysData.keys.key, ...addedKeys];
    writeFileSync(targetPath, JSON.stringify(keysData));
  }

  if (errors.length > 0) {
    const errorDetails = errors.map((err) => `${err.file ? `[${basename(err.file)}] ` : ''}${err.message}`).join('\n');
    const err = new Error(`Some certificates could not be imported:\n${errorDetails}`);
    (err as Error & { addedCount?: number }).addedCount = addedKeys.length;
    throw err;
  }

  return addedKeys.length;
}

export function listCertificates(customKeysPath?: string): any[] {
  const targetPath = customKeysPath || keysJsonPath;
  if (!existsSync(targetPath)) {
    return [];
  }
  let keysData: any;
  try {
    keysData = JSON.parse(readFileSync(targetPath, 'utf8'));
  } catch {
    return [];
  }
  if (!keysData.keys || !Array.isArray(keysData.keys.key)) {
    return [];
  }
  return keysData.keys.key;
}

export function showCertificate(selector: string, customKeysPath?: string): any {
  const targetPath = customKeysPath || keysJsonPath;
  if (!existsSync(targetPath)) {
    throw new Error(`keys.json not found at ${targetPath}`);
  }
  let keysData: any;
  try {
    keysData = JSON.parse(readFileSync(targetPath, 'utf8'));
  } catch (e: any) {
    throw new Error(`Failed to parse keys.json: ${e.message}`);
  }
  if (!keysData.keys || !Array.isArray(keysData.keys.key)) {
    throw new Error('No certificates found.');
  }

  const parts = selector.split(':');
  if (parts.length !== 2) {
    throw new Error('Invalid selector format. Expected <issuerCode>:<keyId> (e.g. 1080:8)');
  }
  const [rics, keyId] = parts;
  const finalRics = /^\d+$/.test(rics) ? String(parseInt(rics, 10)) : rics;
  const finalKeyId = /^\d+$/.test(keyId) ? String(parseInt(keyId, 10)) : keyId;

  const key = keysData.keys.key.find((k: any) => k.issuerCode.includes(finalRics) && k.id.includes(finalKeyId));

  if (!key) {
    throw new Error(`Certificate not found for selector "${selector}".`);
  }

  return key;
}
