import { Calendar, Train, User } from 'lucide-react';

interface UFlexDetailsProps {
  containerData: any;
}

export function UFlexDetails({ containerData }: UFlexDetailsProps) {
  if (!containerData) return null;

  // Support both flattened and nested (FCB_Container) schemas
  const fcb = containerData.FCB_Container || containerData;
  const raw = fcb.raw || {};

  const issuing = fcb.issuingDetail || raw.issuingDetail || {};

  // Extract travelers
  let travelers: any[] = [];
  const travelerDetail = raw.travelerDetail || fcb.travelerDetail || {};
  if (travelerDetail.traveler) {
    const t = travelerDetail.traveler;
    // It can be a single traveler object (TravelerType) or an array
    if (Array.isArray(t)) {
      travelers = t;
    } else if (typeof t === 'object') {
      // Sometimes it's nested as { TravelerType: { ... } } or directly { ... }
      if (t.TravelerType) {
        travelers = Array.isArray(t.TravelerType) ? t.TravelerType : [t.TravelerType];
      } else {
        travelers = [t];
      }
    }
  }

  // Extract documents
  let documents: any[] = [];
  const docs = raw.transportDocument || fcb.transportDocument || [];
  if (Array.isArray(docs)) {
    documents = docs;
  } else if (typeof docs === 'object') {
    if (docs.DocumentData) {
      documents = Array.isArray(docs.DocumentData) ? docs.DocumentData : [docs.DocumentData];
    } else {
      documents = [docs];
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Reisende */}
      {travelers.length > 0 && (
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontWeight: 800,
              marginBottom: '0.75rem',
              textTransform: 'uppercase'
            }}
          >
            <User size={18} style={{ color: 'var(--accent-pink)' }} />
            Reisende
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
            {travelers.map((traveler: any, idx: number) => (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: static decoded ticket data
                key={idx}
                className="brutal-card"
                style={{
                  padding: '0.75rem 1rem',
                  margin: 0,
                  boxShadow: '2px 2px 0px #000',
                  borderWidth: '2px',
                  flex: '1 1 200px'
                }}
              >
                <div style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>
                  {traveler.firstName} {traveler.lastName}
                </div>
                <div style={{ fontSize: '0.85rem', marginTop: '0.25rem', color: '#555' }}>
                  Typ:{' '}
                  <span
                    className="brutal-badge brutal-badge-teal"
                    style={{ borderWidth: '1px', padding: '0.1rem 0.4rem' }}
                  >
                    {typeof traveler.passengerType === 'object'
                      ? Object.keys(traveler.passengerType)[0]
                      : traveler.passengerType || 'Erwachsener'}
                  </span>
                </div>
                {(traveler.yearOfBirth || traveler.monthOfBirth || traveler.dayOfBirthInMonth) && (
                  <div style={{ fontSize: '0.85rem', marginTop: '0.25rem' }}>
                    Geburtsdatum: {traveler.dayOfBirthInMonth || '?'}.{traveler.monthOfBirth || '?'}.
                    {traveler.yearOfBirth || '?'}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Ausstellungs-Details */}
      <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontWeight: 800,
            marginBottom: '0.75rem',
            textTransform: 'uppercase'
          }}
        >
          <Calendar size={18} style={{ color: 'var(--accent-teal)' }} />
          Ausstellungs-Details
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', border: '2px solid #000' }}>
          <tbody>
            <tr style={{ borderBottom: '2px solid #000' }}>
              <td
                style={{
                  padding: '0.5rem',
                  fontWeight: 'bold',
                  background: '#f5f5f5',
                  width: '40%',
                  borderRight: '2px solid #000'
                }}
              >
                Herausgeber
              </td>
              <td style={{ padding: '0.5rem' }}>
                {issuing.issuerName || issuing.issuerNum || 'Unbekannt'} (
                {issuing.issuerNum || issuing.securityProviderNum})
              </td>
            </tr>
            {(issuing.issuingYear || issuing.issuingDay) && (
              <tr style={{ borderBottom: '2px solid #000' }}>
                <td
                  style={{
                    padding: '0.5rem',
                    fontWeight: 'bold',
                    background: '#f5f5f5',
                    borderRight: '2px solid #000'
                  }}
                >
                  Datum der Ausstellung
                </td>
                <td style={{ padding: '0.5rem' }}>
                  Jahr: {issuing.issuingYear} | Tag im Jahr: {issuing.issuingDay}
                </td>
              </tr>
            )}
            {issuing.issuingTime !== undefined && (
              <tr style={{ borderBottom: '2px solid #000' }}>
                <td
                  style={{
                    padding: '0.5rem',
                    fontWeight: 'bold',
                    background: '#f5f5f5',
                    borderRight: '2px solid #000'
                  }}
                >
                  Uhrzeit der Ausstellung
                </td>
                <td style={{ padding: '0.5rem' }}>
                  {String(Math.floor(issuing.issuingTime / 60)).padStart(2, '0')}:
                  {String(issuing.issuingTime % 60).padStart(2, '0')} Uhr
                </td>
              </tr>
            )}
            {issuing.issuerPNR && (
              <tr style={{ borderBottom: '2px solid #000' }}>
                <td
                  style={{
                    padding: '0.5rem',
                    fontWeight: 'bold',
                    background: '#f5f5f5',
                    borderRight: '2px solid #000'
                  }}
                >
                  PNR (Auftragsnummer)
                </td>
                <td style={{ padding: '0.5rem', fontFamily: 'monospace', fontWeight: 'bold' }}>{issuing.issuerPNR}</td>
              </tr>
            )}
            {issuing.currency && (
              <tr>
                <td
                  style={{
                    padding: '0.5rem',
                    fontWeight: 'bold',
                    background: '#f5f5f5',
                    borderRight: '2px solid #000'
                  }}
                >
                  Währung
                </td>
                <td style={{ padding: '0.5rem' }}>{issuing.currency}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Dokumente */}
      {documents.length > 0 && (
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontWeight: 800,
              marginBottom: '0.75rem',
              textTransform: 'uppercase'
            }}
          >
            <Train size={18} style={{ color: 'var(--accent-yellow)' }} />
            Reisedokumente
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {documents.map((doc: any, idx: number) => {
              const ticketObj = doc.ticket || doc || {};
              const ticketType = Object.keys(ticketObj)[0] || 'Unbekanntes Ticket';
              const ticketDetails = ticketObj[ticketType] || ticketObj;

              return (
                <div
                  // biome-ignore lint/suspicious/noArrayIndexKey: static decoded ticket data
                  key={idx}
                  className="brutal-card"
                  style={{ padding: '1rem', margin: 0, borderWidth: '2px', boxShadow: '2px 2px 0px #000' }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '0.5rem'
                    }}
                  >
                    <span className="brutal-badge brutal-badge-yellow" style={{ fontSize: '0.8rem' }}>
                      {ticketType.toUpperCase()}
                    </span>
                  </div>
                  {ticketDetails && typeof ticketDetails === 'object' ? (
                    <div style={{ fontSize: '0.85rem' }}>
                      {Object.entries(ticketDetails).map(([key, val]: [string, any]) => {
                        if (typeof val === 'object') {
                          // If it's a tariff description or restriction
                          if (key === 'tariffs' && val.TariffType) {
                            return (
                              <div
                                key={key}
                                style={{ display: 'flex', borderBottom: '1px solid #eee', padding: '0.25rem 0' }}
                              >
                                <span style={{ fontWeight: 'bold', width: '40%' }}>Tarif:</span>
                                <span>{val.TariffType.tariffDesc || 'Standard'}</span>
                              </div>
                            );
                          }
                          return null;
                        }
                        return (
                          <div
                            key={key}
                            style={{ display: 'flex', borderBottom: '1px solid #eee', padding: '0.25rem 0' }}
                          >
                            <span style={{ fontWeight: 'bold', width: '40%' }}>{key}:</span>
                            <span>{key === 'price' ? `${(val / 100).toFixed(2)} €` : String(val)}</span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div style={{ fontSize: '0.85rem', color: '#555' }}>Keine detaillierten Felder vorhanden.</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
