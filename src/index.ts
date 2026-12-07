import interpretBarcode, { type ParsedUIC918Barcode } from './barcode-data.js';
import { ZXing } from './barcode-reader.js';
import { loadFileOrBuffer } from './checkInput.js';
import { parseHexInput } from './hex.js';

export type ReadBarcodeOptions = {
  verifySignature?: boolean;
};

export const readBarcode = async (
  input: string | Buffer,
  options?: ReadBarcodeOptions
): Promise<ParsedUIC918Barcode> => {
  const defaults = {
    verifySignature: false
  };
  const opts: ReadBarcodeOptions = Object.assign({}, defaults, options);

  const imageBuffer = await loadFileOrBuffer(input);
  const barcodeData = await ZXing(imageBuffer);
  const ticket = await interpretBarcode(barcodeData, opts.verifySignature);
  return ticket;
};

/**
 * Decodes and parses a UIC-918.3 barcode directly from a raw hex string, Buffer, or Uint8Array.
 */
export const readHexBarcode = async (
  input: string | Buffer | Uint8Array,
  options?: ReadBarcodeOptions
): Promise<ParsedUIC918Barcode> => {
  const opts: ReadBarcodeOptions = { verifySignature: false, ...options };
  const barcodeData = parseHexInput(input);
  return interpretBarcode(barcodeData, opts.verifySignature);
};

export { addCertificate, listCertificates, showCertificate } from './add_certificate.js';
export type { ParsedUIC918Barcode } from './barcode-data.js';
export { default as interpretBarcode } from './barcode-data.js';
export { parseHexInput } from './hex.js';
export type { UFLEXTicket } from './types/UFLEXTicket.js';
export { parseUFLEX } from './uflex.js';
