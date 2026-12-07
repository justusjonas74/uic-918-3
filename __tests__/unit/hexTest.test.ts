import { describe, expect, test } from 'vitest';
import { TicketDataContainer } from '../../src/barcode-data.js';
import { TicketSignatureVerficationStatus } from '../../src/check_signature.js';
import { parseHexInput, readHexBarcode } from '../../src/index.js';

const VALID_V1_HEX =
  '2355543031313038303030303037302C0214239CE59CD65ACA33FCC59C2141C51BA825EF1B400214352E9631C8405E2662207868C631959F45D21CDF0000000030343035789C0B8DF77075743130343030353634B030F0B508313130767564400246E60646460646A686068686062EAE2EAEA1F1213E8E91404DC6868641CE2146060686C6406C01A48C811C034BB7C48CA2ECC4A29254A0B146407596062051DFD2E292D4A2DCC43C030333B8A8B16F6205D05CB05EA02B8C2C5C524B4B8A93337212F35274433293B3534B14BCF2934AC02C0343A07120080440B7189A9A02293310C72020B5A8383F4F23354FD3C018C835343001293201B9DBC00C2C600A12006AD003EA37333047881858012933B043116A8C812216081163B01A33339888A19121483DD070A0638CCDDD0FEFC929C94C5728CBCF5500DBA007B2582129B318CC35067343E3DD7C5C2340CE33334E5AC2C87B48BAA52FD0424B499089CB9263D6A3C56E3C8F0E3A883237B0CD3AF44164D6AB672F4E3DB975E8CE9D130C0D4D6A0CFC0C2758FC16DC73E50ECD156E6F397678F1B43D36BB52D5CC190C33981C1C64F0851A93681BA3D91E06C6D72E6B6E4E4E4B79F8C099AFA167C55FAF052A0E0D5F1785651D6C6610101039F6804D97010007F695FA';

const INVALID_SIG_V1_HEX =
  '2355543031313038303030303037302C0214239CE59CD65ACA33FCC59C2141C51BA825EF1B400214452E9631C8405E2662207868C631959F45D21CDF0000000030343035789C0B8DF77075743130343030353634B030F0B508313130767564400246E60646460646A686068686062EAE2EAEA1F1213E8E91404DC6868641CE2146060686C6406C01A48C811C034BB7C48CA2ECC4A29254A0B146407596062051DFD2E292D4A2DCC43C030333B8A8B16F6205D05CB05EA02B8C2C5C524B4B8A93337212F35274433293B3534B14BCF2934AC02C0343A07120080440B7189A9A02293310C72020B5A8383F4F23354FD3C018C835343001293201B9DBC00C2C600A12006AD003EA37333047881858012933B043116A8C812216081163B01A33339888A19121483DD070A0638CCDDD0FEFC929C94C5728CBCF5500DBA007B2582129B318CC35067343E3DD7C5C2340CE33334E5AC2C87B48BAA52FD0424B499089CB9263D6A3C56E3C8F0E3A883237B0CD3AF44164D6AB672F4E3DB975E8CE9D130C0D4D6A0CFC0C2758FC16DC73E50ECD156E6F397678F1B43D36BB52D5CC190C33981C1C64F0851A93681BA3D91E06C6D72E6B6E4E4E4B79F8C099AFA167C55FAF052A0E0D5F1785651D6C6610101039F6804D97010007F695FA';

const UFLEX_V2_HEX =
  '23555430323336333444545830336889ACAFB6D8C79A13B6D7E54D6D3B7EFE14306B002C2E300D55CFBCBBAA376E8517A89C7330A43BBD02C60C7DD7653E7C64F6B564F24520D2348741652F1B5630313935789C0B8D77F3718D30303630B4342C5261EE71CA7869512838F5EAC5B3BD0B37B6EE9C78B1F5E4D29937A79EECBCBA73C256D9AD9D0A2D2EF97E2169793A0A5C9D0FB87C132B327333733213F3B87C4B8B4B528B7213F3F2781238189A4C1BBC194EB040D5726F57E767E233628A5AC23081A1D1A56B7223D305968606A58E53AF5E3C3B76E1C6A13B275E5C3A76EDD40B163D09A6DC0807E66B9D91B3D978380F1F68EE6998B692C1A391F1B5CB9AABCD6C0C0A0A9A1602BA0C8E502E030021D24EE8';

describe('hex input support', () => {
  describe('parseHexInput()', () => {
    test('should parse plain hex string', () => {
      const buf = parseHexInput('235554');
      expect(buf).toEqual(Buffer.from([0x23, 0x55, 0x54]));
    });

    test('should parse hex string with 0x or 0X prefix', () => {
      expect(parseHexInput('0x235554')).toEqual(Buffer.from([0x23, 0x55, 0x54]));
      expect(parseHexInput('0X235554')).toEqual(Buffer.from([0x23, 0x55, 0x54]));
    });

    test('should strip whitespace, newlines, colons, and dashes from hex string', () => {
      const formatted = '  0x23 55:54-30\n31\t ';
      expect(parseHexInput(formatted)).toEqual(Buffer.from('2355543031', 'hex'));
    });

    test('should accept Buffer and Uint8Array inputs', () => {
      const buf = Buffer.from('235554', 'hex');
      const uint8 = new Uint8Array([0x23, 0x55, 0x54]);

      expect(parseHexInput(buf)).toBe(buf);
      expect(parseHexInput(uint8)).toEqual(buf);
    });

    test('should throw on empty inputs', () => {
      expect(() => parseHexInput('')).toThrow(/must not be empty/);
      expect(() => parseHexInput('   ')).toThrow(/must not be empty/);
      expect(() => parseHexInput('0x')).toThrow(/must not be empty/);
      expect(() => parseHexInput(Buffer.alloc(0))).toThrow(/must not be empty/);
      expect(() => parseHexInput(new Uint8Array(0))).toThrow(/must not be empty/);
    });

    test('should throw on odd-length or non-hexadecimal strings', () => {
      expect(() => parseHexInput('123')).toThrow(/length must be even/);
      expect(() => parseHexInput('0x1234zz')).toThrow(/non-hexadecimal/);
    });

    test('should throw on unsupported runtime input types', () => {
      expect(() => parseHexInput(123 as unknown as string)).toThrow(/must be a hex string, Buffer, or Uint8Array/);
      expect(() => parseHexInput(null as unknown as string)).toThrow(/must be a hex string, Buffer, or Uint8Array/);
    });
  });

  describe('readHexBarcode()', () => {
    test('should decode a valid v1 barcode from plain, 0x-prefixed, and formatted hex strings', async () => {
      const plainTicket = await readHexBarcode(VALID_V1_HEX);
      const prefixedTicket = await readHexBarcode(`0x${VALID_V1_HEX}`);
      const spacedTicket = await readHexBarcode(`0x${VALID_V1_HEX.replace(/(.{4})(?=.)/g, '$1:')}`);

      expect(plainTicket.version).toBe(1);
      expect(plainTicket.ticketContainers.length).toBeGreaterThan(0);
      expect(prefixedTicket.version).toBe(1);
      expect(spacedTicket.version).toBe(1);
    });

    test('should decode a valid v1 barcode from Buffer and Uint8Array', async () => {
      const buf = Buffer.from(VALID_V1_HEX, 'hex');
      const uint8 = new Uint8Array(buf);

      const fromBuf = await readHexBarcode(buf);
      const fromUint8 = await readHexBarcode(uint8);

      expect(fromBuf.version).toBe(1);
      expect(fromBuf.ticketContainers.length).toBeGreaterThan(0);
      expect(fromUint8.version).toBe(1);
      expect(fromUint8.ticketContainers.length).toBeGreaterThan(0);
    });

    test('should verify valid and invalid signatures when verifySignature is true', async () => {
      const validTicket = await readHexBarcode(`0x${VALID_V1_HEX}`, { verifySignature: true });
      expect(validTicket.isSignatureValid).toBe(true);
      expect(validTicket.validityOfSignature).toBe(TicketSignatureVerficationStatus.VALID);

      const invalidTicket = await readHexBarcode(Buffer.from(INVALID_SIG_V1_HEX, 'hex'), { verifySignature: true });
      expect(invalidTicket.isSignatureValid).toBe(false);
      expect(invalidTicket.validityOfSignature).toBe(TicketSignatureVerficationStatus.INVALID);
    });

    test('should decode a v2 U_FLEX barcode from hex string and Buffer', async () => {
      const fromHex = await readHexBarcode(UFLEX_V2_HEX);
      const fromBuffer = await readHexBarcode(Buffer.from(UFLEX_V2_HEX, 'hex'));

      for (const ticket of [fromHex, fromBuffer]) {
        expect(ticket.version).toBe(2);
        const uflex = ticket.ticketContainers.find(
          (c) => c instanceof TicketDataContainer && c.id === 'U_FLEX' && c.version === '03'
        );
        expect(uflex).toBeInstanceOf(TicketDataContainer);
      }
    });

    test('should reject invalid hex input with descriptive error', async () => {
      await expect(readHexBarcode('not_valid_hex')).rejects.toThrow(/Invalid hex string/);
    });
  });
});
