export type InputTab = 'hex' | 'upload';

export interface TicketContainer {
  id: string;
  version: string;
  length: number;
  container_data: any;
}

export interface DecodedTicket {
  version: number;
  header: {
    umid: string;
    mt_version: string;
    rics: string;
    key_id: string;
  };
  signature: string;
  ticketDataLength: string;
  ticketDataRaw: string;
  ticketDataUncompressed: string;
  ticketContainers: TicketContainer[];
  validityOfSignature?: string;
  isSignatureValid?: boolean;
}

// Map of common railway RICS codes to their operator names
export const RICS_MAP: Record<string, string> = {
  '1080': 'Deutsche Bahn (DB)',
  '0080': 'Deutsche Bahn (DB)',
  '1181': 'Österreichische Bundesbahnen (ÖBB)',
  '0081': 'Österreichische Bundesbahnen (ÖBB)',
  '1185': 'Schweizerische Bundesbahnen (SBB)',
  '0085': 'Schweizerische Bundesbahnen (SBB)',
  '1187': 'SNCF (Frankreich)',
  '1088': 'SNCB (Belgien)',
  '1184': 'Nederlandse Spoorwegen (NS)',
  '0084': 'Nederlandse Spoorwegen (NS)',
  '1186': 'DSB (Dänemark)',
  '1154': 'České dráhy (ČD, Tschechien)',
  '1151': 'PKP (Polen)',
  '0083': 'Trenitalia (Italien)',
  '1183': 'Trenitalia (Italien)'
};

// Format RICS organization code
export function formatRICS(rics: string): string {
  const cleanRics = String(Number(rics));
  return RICS_MAP[cleanRics] ? `${cleanRics} - ${RICS_MAP[cleanRics]}` : cleanRics;
}
