import { Ticket } from 'lucide-react';
import { type DecodedTicket, formatRICS } from './types';

interface TicketSummaryProps {
  ticket: DecodedTicket;
}

export function TicketSummary({ ticket }: TicketSummaryProps) {
  return (
    <div className="brutal-card" style={{ background: 'var(--bg-white)' }}>
      <div className="brutal-card-header" style={{ background: 'var(--accent-teal)' }}>
        <span>TICKET DETAILS</span>
        <Ticket size={20} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ border: '2px solid #000', padding: '0.5rem', background: '#f9f9f9' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 900, color: '#666', textTransform: 'uppercase' }}>
            Bahnunternehmen (RICS)
          </div>
          <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>{formatRICS(ticket.header.rics)}</div>
        </div>
        <div style={{ border: '2px solid #000', padding: '0.5rem', background: '#f9f9f9' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 900, color: '#666', textTransform: 'uppercase' }}>
            Schlüssel-ID (Key ID)
          </div>
          <div style={{ fontWeight: 800, fontSize: '0.95rem', fontFamily: 'monospace' }}>{ticket.header.key_id}</div>
        </div>
        <div style={{ border: '2px solid #000', padding: '0.5rem', background: '#f9f9f9' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 900, color: '#666', textTransform: 'uppercase' }}>
            Barcode Version
          </div>
          <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>Version {ticket.version}</div>
        </div>
        <div style={{ border: '2px solid #000', padding: '0.5rem', background: '#f9f9f9' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 900, color: '#666', textTransform: 'uppercase' }}>
            UMID (Unique Ticket ID)
          </div>
          <div style={{ fontWeight: 800, fontSize: '0.95rem', fontFamily: 'monospace', wordBreak: 'break-all' }}>
            {ticket.header.umid}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <span className="brutal-badge brutal-badge-yellow">Data Length: {ticket.ticketDataLength} Bytes</span>
        <span className="brutal-badge brutal-badge-teal">Containers: {ticket.ticketContainers.length}</span>
      </div>
    </div>
  );
}
