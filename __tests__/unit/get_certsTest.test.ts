import { describe, expect, test } from 'vitest';
import { getCertByID } from '../../src/get_certs.js';

describe('get_certs.js', () => {
  describe('getCertByID', () => {
    test('should return a certificate if key is found', async () => {
      await expect(getCertByID(1080, '8')).resolves.toBeInstanceOf(Object);
      await expect(getCertByID(1080, '8')).resolves.toHaveProperty('issuerName');
      await expect(getCertByID(1080, '8')).resolves.toHaveProperty('issuerCode');
      await expect(getCertByID(1080, '8')).resolves.toHaveProperty('versionType');
      await expect(getCertByID(1080, '8')).resolves.toHaveProperty('signatureAlgorithm');
      await expect(getCertByID(1080, '8')).resolves.toHaveProperty('id');
      await expect(getCertByID(1080, '8')).resolves.toHaveProperty('publicKey');
    });
    test('should return undefined if key not found', async () => {
      await expect(getCertByID(1, '1')).resolves.toBeUndefined();
    });
  });
});
