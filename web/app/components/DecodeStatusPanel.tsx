import { Ticket, XCircle } from 'lucide-react';

interface DecodeStatusPanelProps {
  loading: boolean;
  error: string | null;
  hasResult: boolean;
}

export function DecodeStatusPanel({ loading, error, hasResult }: DecodeStatusPanelProps) {
  return (
    <>
      {/* Empty State */}
      {!loading && !error && !hasResult && (
        <div
          className="brutal-card"
          style={{
            minHeight: '300px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            borderStyle: 'dashed',
            background: 'transparent',
            boxShadow: 'none'
          }}
        >
          <Ticket size={48} style={{ color: '#aaa', marginBottom: '1rem' }} />
          <p style={{ fontWeight: 800, textTransform: 'uppercase', color: '#555', textAlign: 'center' }}>
            Bereit für Dekodierung
          </p>
          <p
            style={{
              fontSize: '0.85rem',
              color: '#777',
              textAlign: 'center',
              marginTop: '0.25rem',
              maxWidth: '300px'
            }}
          >
            Füge links einen Hex-String ein oder lade ein Barcode-Bild hoch. Die dekodierten Ticket-Daten erscheinen
            hier.
          </p>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div
          className="brutal-card"
          style={{
            minHeight: '300px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            background: '#fff'
          }}
        >
          <div
            style={{
              animation: 'spin 2s linear infinite',
              border: '8px solid #f3f3f3',
              borderTop: '8px solid #000',
              borderRadius: '50%',
              width: '50px',
              height: '50px',
              marginBottom: '1rem'
            }}
          />
          <p style={{ fontWeight: 900, textTransform: 'uppercase', fontSize: '1.25rem' }}>Dekodiere Daten...</p>
          <p style={{ fontSize: '0.85rem', color: '#666', marginTop: '0.25rem' }}>
            Lese Barcode und entpacke Datencontainer. Bitte warten.
          </p>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="brutal-card" style={{ background: 'var(--accent-pink)', color: '#fff', padding: '1.5rem' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontWeight: 900,
              fontSize: '1.25rem',
              marginBottom: '1rem',
              textTransform: 'uppercase'
            }}
          >
            <XCircle size={24} style={{ color: '#fff' }} />
            Dekodierung Fehlgeschlagen
          </div>
          <p
            style={{
              fontWeight: 800,
              fontSize: '1rem',
              background: '#000',
              padding: '0.75rem',
              border: '2px solid #fff'
            }}
          >
            {error}
          </p>
          <p style={{ fontSize: '0.85rem', marginTop: '1rem', lineHeight: 1.4 }}>
            Bitte stelle sicher, dass:
            <br />- Der Hex-String vollständig und korrekt ist.
            <br />- Das Bild einen gut erkennbaren Aztec-Barcode enthält.
            <br />- Das Ticket dem UIC-918.3 Standard entspricht.
          </p>
        </div>
      )}
    </>
  );
}
