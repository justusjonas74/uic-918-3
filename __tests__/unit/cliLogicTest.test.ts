import { afterEach, describe, expect, test, vi } from 'vitest';
import { interpretHexBarcode } from '../../src/cli-logic.js';

const VALID_V1_HEX =
  '2355543031313038303030303037302C0214239CE59CD65ACA33FCC59C2141C51BA825EF1B400214352E9631C8405E2662207868C631959F45D21CDF0000000030343035789C0B8DF77075743130343030353634B030F0B508313130767564400246E60646460646A686068686062EAE2EAEA1F1213E8E91404DC6868641CE2146060686C6406C01A48C811C034BB7C48CA2ECC4A29254A0B146407596062051DFD2E292D4A2DCC43C030333B8A8B16F6205D05CB05EA02B8C2C5C524B4B8A93337212F35274433293B3534B14BCF2934AC02C0343A07120080440B7189A9A02293310C72020B5A8383F4F23354FD3C018C835343001293201B9DBC00C2C600A12006AD003EA37333047881858012933B043116A8C812216081163B01A33339888A19121483DD070A0638CCDDD0FEFC929C94C5728CBCF5500DBA007B2582129B318CC35067343E3DD7C5C2340CE33334E5AC2C87B48BAA52FD0424B499089CB9263D6A3C56E3C8F0E3A883237B0CD3AF44164D6AB672F4E3DB975E8CE9D130C0D4D6A0CFC0C2758FC16DC73E50ECD156E6F397678F1B43D36BB52D5CC190C33981C1C64F0851A93681BA3D91E06C6D72E6B6E4E4E4B79F8C099AFA167C55FAF052A0E0D5F1785651D6C6610101039F6804D97010007F695FA';

describe('cli-logic interpretHexBarcode()', () => {
  const originalExitCode = process.exitCode;

  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = originalExitCode;
  });

  test('should decode and print containers for valid hex input', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    await interpretHexBarcode(`0x${VALID_V1_HEX}`);

    expect(errSpy).not.toHaveBeenCalled();
    expect(logSpy).toHaveBeenCalled();
    const output = logSpy.mock.calls.map((args) => args.join(' ')).join('\n');
    expect(output).toContain('Container');
    expect(process.exitCode).toBeUndefined();
  });

  test('should print signature verification result when verifySignature is true', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    await interpretHexBarcode(VALID_V1_HEX, { verifySignature: true });

    expect(errSpy).not.toHaveBeenCalled();
    const output = logSpy.mock.calls.map((args) => args.join(' ')).join('\n');
    expect(output).toContain('Signature');
    expect(output).toContain('VALID');
    expect(process.exitCode).toBeUndefined();
  });

  test('should log error and set process.exitCode = 1 on invalid hex input', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    await interpretHexBarcode('not_valid_hex');

    expect(logSpy).not.toHaveBeenCalled();
    expect(errSpy).toHaveBeenCalledTimes(1);
    expect(String(errSpy.mock.calls[0][0])).toContain('Invalid hex string');
    expect(process.exitCode).toBe(1);
  });
});
