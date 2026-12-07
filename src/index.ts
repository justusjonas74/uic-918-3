import interpretBarcode, { type ParsedUIC918Barcode } from './barcode-data.js';
import { ZXing } from './barcode-reader.js';
import { loadFileOrBuffer } from './checkInput.js';

type ReadBarcodeOptions = {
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

export { addCertificate, listCertificates, showCertificate } from './add_certificate.js';
export type { ParsedUIC918Barcode } from './barcode-data.js';
export { default as interpretBarcode } from './barcode-data.js';
export type { UFLEXTicket } from './types/UFLEXTicket.js';
export { parseUFLEX } from './uflex.js';
