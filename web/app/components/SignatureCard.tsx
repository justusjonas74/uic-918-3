import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';

interface SignatureCardProps {
  isSignatureValid?: boolean;
  validityOfSignature?: string;
  rics: string;
  keyId: string;
}

export function SignatureCard({ isSignatureValid, validityOfSignature, rics, keyId }: SignatureCardProps) {
  if (isSignatureValid) {
    return (
      <div className="signature-status status-valid">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
          <CheckCircle2 size={24} />
          <span>Signatur erfolgreich verifiziert!</span>
        </div>
      </div>
    );
  }

  if (validityOfSignature === 'Public Key not found') {
    return (
      <div className="signature-status status-unknown">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            flexDirection: 'column'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertTriangle size={24} />
            <span>Signaturschlüssel fehlt</span>
          </div>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'none' }}>
            (Für RICS {rics} und Key-ID {keyId} wurde kein lokaler Zertifikatsschlüssel gefunden.)
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="signature-status status-invalid">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
        <XCircle size={24} />
        <span>Ungültige Signatur!</span>
      </div>
    </div>
  );
}
