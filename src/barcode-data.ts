import { unzipSync } from 'zlib';
import { TicketSignatureVerficationStatus, verifyTicket } from './check_signature.js';
import type { SupportedTypes } from './FieldsType.js';
import TicketContainer, { type TicketContainerType } from './TicketContainer.js';
import { interpretField, type interpretFieldResult, parseContainers, type parsingFunction } from './utils.js';

// Get raw data and uncompress the TicketData
function getVersion(data: Buffer): number {
  return parseInt(data.subarray(3, 5).toString(), 10);
}

function getLengthOfSignatureByVersion(version: number): number {
  if (version !== 1 && version !== 2) {
    throw new Error(
      `Barcode header contains a version of ${version} (instead of 1 or 2), which is not supported by this library yet.`
    );
  }
  const lengthOfSignature = version === 1 ? 50 : 64;
  return lengthOfSignature;
}

export type BarcodeHeader = {
  umid: Buffer;
  mt_version: Buffer;
  rics: Buffer;
  key_id: Buffer;
};

function getHeader(data: Buffer): BarcodeHeader {
  const umid = data.subarray(0, 3);
  const mt_version = data.subarray(3, 5);
  const rics = data.subarray(5, 9);
  const key_id = data.subarray(9, 14);
  return { umid, mt_version, rics, key_id };
}

function getSignature(data: Buffer, version: number): Buffer {
  return data.subarray(14, 14 + getLengthOfSignatureByVersion(version));
}

function getTicketDataLength(data: Buffer, version: number): Buffer {
  return data.subarray(getLengthOfSignatureByVersion(version) + 14, getLengthOfSignatureByVersion(version) + 18);
}

function getTicketDataRaw(data: Buffer, version: number): Buffer {
  return data.subarray(getLengthOfSignatureByVersion(version) + 18, data.length);
}

function getTicketDataUncompressed(data: Buffer): Buffer {
  if (data && data.length > 0) {
    return unzipSync(data);
  } else {
    return data;
  }
}

// Interpreters for uncompressed Ticket Data
export class TicketDataContainer {
  id: string;
  version: string;
  length: number;
  container_data: Buffer | interpretFieldResult;
  private _data: Buffer;
  private _initialized: boolean = false;

  constructor(data: Buffer) {
    this.id = data.subarray(0, 6).toString();
    this.version = data.subarray(6, 8).toString();
    this.length = parseInt(data.subarray(8, 12).toString(), 10);
    this._data = data.subarray(12, data.length);
    this.container_data = this._data;
  }

  async initialize(): Promise<void> {
    if (this._initialized) {
      return;
    }
    this.container_data = await TicketDataContainer.parseFields(this.id, this.version, this._data);
    this._initialized = true;
  }

  static async parseFields(id: string, version: string, data: Buffer): Promise<Buffer | interpretFieldResult> {
    const fields = getBlockTypeFieldsByIdAndVersion(id, version);
    if (fields) {
      return await interpretField(data, fields.dataFields);
    } else {
      console.log(`ALERT: Container with id ${id} and version ${version} isn't implemented for TicketContainer ${id}.`);
      return data;
    }
  }
}

const interpretTicketContainer: parsingFunction = (data: Buffer): [TicketDataContainer, Buffer] => {
  const length = parseInt(data.subarray(8, 12).toString(), 10);
  const remainder = data.subarray(length, data.length);
  const container = new TicketDataContainer(data.subarray(0, length));
  return [container, remainder];
};

function getBlockTypeFieldsByIdAndVersion(id: string, version: string): TicketContainerType | undefined {
  return TicketContainer.find((ticketContainer) => ticketContainer.name === id && ticketContainer.version === version);
}
export type ParsedUIC918Barcode = {
  version: number;
  header: BarcodeHeader;
  signature: Buffer;
  ticketDataLength: Buffer;
  ticketDataRaw: Buffer;
  ticketDataUncompressed: Buffer;
  ticketContainers: SupportedTypes[];
  validityOfSignature?: TicketSignatureVerficationStatus;
  isSignatureValid?: boolean;
};
async function parseBarcodeData(data: Buffer, verifySignature: boolean = false): Promise<ParsedUIC918Barcode> {
  const version = getVersion(data);
  const ticketDataRaw = getTicketDataRaw(data, version);
  const ticketDataUncompressed = getTicketDataUncompressed(ticketDataRaw);
  const ticketContainers = parseContainers(ticketDataUncompressed, interpretTicketContainer);

  // Initialize all TicketDataContainer instances
  for (const container of ticketContainers) {
    if (container instanceof TicketDataContainer) {
      await container.initialize();
    }
  }

  const ticket: ParsedUIC918Barcode = {
    version,
    header: getHeader(data),
    signature: getSignature(data, version),
    ticketDataLength: getTicketDataLength(data, version),
    ticketDataRaw,
    ticketDataUncompressed,
    ticketContainers
  };
  if (verifySignature) {
    const validityOfSignature = await verifyTicket(ticket);
    ticket.validityOfSignature = validityOfSignature;
    if (validityOfSignature === TicketSignatureVerficationStatus.VALID) {
      ticket.isSignatureValid = true;
    } else if (validityOfSignature === TicketSignatureVerficationStatus.INVALID) {
      ticket.isSignatureValid = false;
    }
  }
  return ticket;
}

export default parseBarcodeData;
