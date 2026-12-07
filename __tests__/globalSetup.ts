import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ensureTestCerts } from './unit/helper.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export default async function setup(): Promise<void> {
  await ensureTestCerts(join(__dirname, '../keys.json'));
}
