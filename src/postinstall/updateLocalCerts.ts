import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as xml2js from 'xml2js';

interface StoredKey {
  publicKey: string[];
  isCustom?: boolean[];
  [key: string]: unknown;
}

interface StoredKeysFile {
  keys?: {
    key?: StoredKey[];
  };
}

const parser = new xml2js.Parser();

export const url = 'https://railpublickey.uic.org/download.php';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export const filePath = join(__dirname, '../keys.json');

export const updateLocalCerts = async (customFilePath?: string): Promise<void> => {
  try {
    const updatedFilePath = customFilePath || filePath;
    console.log(`Load public keys from ${url} ...`);
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch public keys: ${response.status} ${response.statusText}`);
    }
    console.log('Successfully loaded key file.');
    const xmlData = await response.text();

    let existingCustomKeys: StoredKey[] = [];
    try {
      if (existsSync(updatedFilePath)) {
        const fileContent = readFileSync(updatedFilePath, 'utf8');
        const existingJSON = JSON.parse(fileContent) as StoredKeysFile;
        if (existingJSON.keys && Array.isArray(existingJSON.keys.key)) {
          existingCustomKeys = existingJSON.keys.key.filter((key) => key.isCustom?.[0] === true);
        }
      }
    } catch (e) {
      console.log('Could not read existing keys for merging:', e);
    }

    const result = (await parser.parseStringPromise(xmlData)) as StoredKeysFile;
    if (result.keys && Array.isArray(result.keys.key)) {
      if (existingCustomKeys.length > 0) {
        const downloadedPublicKeys = new Set(result.keys.key.map((key) => key.publicKey[0]));
        const uniqueCustomKeys = existingCustomKeys.filter((key) => !downloadedPublicKeys.has(key.publicKey[0]));
        result.keys.key = [...result.keys.key, ...uniqueCustomKeys];
      }
      writeFileSync(updatedFilePath, JSON.stringify(result));
      console.log(`Loaded ${result.keys.key.length} public keys and saved under "${updatedFilePath}".`);
    }
  } catch (error) {
    console.log(error);
  }
};
