'use client';

import { ArrowRight, Check, Copy, FileCode } from 'lucide-react';
import { useState } from 'react';
import type { TicketContainer } from './types';
import { UFlexDetails } from './UFlexDetails';

interface ContainerAccordionProps {
  containers: TicketContainer[];
}

// Recursive formatter for generic objects
function GenericContainerDetails({ data }: { data: any }) {
  if (!data) return null;
  if (typeof data !== 'object') {
    return <div style={{ fontSize: '0.9rem' }}>{String(data)}</div>;
  }

  return (
    <table style={{ width: '100%', borderCollapse: 'collapse', border: '2px solid #000' }}>
      <tbody>
        {Object.entries(data).map(([key, val]: [string, any]) => {
          let renderedValue = '';
          if (val === null || val === undefined) {
            renderedValue = 'null';
          } else if (typeof val === 'object') {
            renderedValue = JSON.stringify(val);
          } else {
            renderedValue = String(val);
          }

          return (
            <tr key={key} style={{ borderBottom: '2px solid #000' }}>
              <td
                style={{
                  padding: '0.5rem',
                  fontWeight: 'bold',
                  background: '#f5f5f5',
                  width: '35%',
                  borderRight: '2px solid #000',
                  fontSize: '0.85rem'
                }}
              >
                {key}
              </td>
              <td style={{ padding: '0.5rem', fontSize: '0.85rem', fontFamily: 'monospace', wordBreak: 'break-all' }}>
                {renderedValue}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function ContainerAccordion({ containers }: ContainerAccordionProps) {
  const [expandedContainers, setExpandedContainers] = useState<Record<string, boolean>>(() =>
    containers.length > 0 ? { [containers[0].id]: true } : {}
  );
  const [containerViewMode, setContainerViewMode] = useState<Record<string, 'details' | 'json'>>({});
  const [copiedContainerId, setCopiedContainerId] = useState<string | null>(null);

  const toggleContainer = (id: string) => {
    setExpandedContainers((prev) => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const setViewModeForContainer = (id: string, mode: 'details' | 'json') => {
    setContainerViewMode((prev) => ({
      ...prev,
      [id]: mode
    }));
  };

  const copyToClipboard = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedContainerId(id);
    setTimeout(() => {
      setCopiedContainerId((current) => (current === id ? null : current));
    }, 2000);
  };

  return (
    <>
      <h2
        style={{
          fontSize: '1.5rem',
          fontWeight: 900,
          textTransform: 'uppercase',
          marginBottom: '1rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}
      >
        <FileCode size={24} />
        Daten-Container
      </h2>

      {containers.map((container) => {
        const isOpen = expandedContainers[container.id];
        const viewMode = containerViewMode[container.id] || 'details';
        const isCopied = copiedContainerId === container.id;

        return (
          <div key={container.id} className="brutal-card" style={{ padding: '0 0 1rem 0', overflow: 'hidden' }}>
            {/* Container Title Header Accordion Trigger */}
            <button
              type="button"
              onClick={() => toggleContainer(container.id)}
              style={{
                width: '100%',
                border: 'none',
                background: isOpen ? 'var(--accent-yellow)' : '#fff',
                padding: '1rem',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderBottom: '4px solid #000',
                fontWeight: 900,
                fontSize: '1.1rem',
                textTransform: 'uppercase',
                userSelect: 'none',
                textAlign: 'left'
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span className="brutal-badge brutal-badge-teal" style={{ background: '#000', color: '#fff' }}>
                  {container.id}
                </span>
                <span style={{ fontSize: '0.85rem', fontWeight: 800 }}>
                  [ Version {container.version} | {container.length} Bytes ]
                </span>
              </span>
              <span
                style={{
                  transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)',
                  transition: 'transform 0.15s ease',
                  fontWeight: 900
                }}
              >
                <ArrowRight size={20} />
              </span>
            </button>

            {/* Container Content Body */}
            {isOpen && (
              <div style={{ padding: '1rem' }}>
                {/* Tab Switcher inside Container (Details vs JSON) */}
                <div style={{ display: 'flex', gap: '0.25rem', marginBottom: '1rem' }}>
                  <button
                    type="button"
                    className="brutal-btn"
                    onClick={() => setViewModeForContainer(container.id, 'details')}
                    style={{
                      padding: '0.25rem 0.75rem',
                      fontSize: '0.75rem',
                      background: viewMode === 'details' ? 'var(--accent-teal)' : '#fff',
                      boxShadow: '2px 2px 0px #000',
                      borderWidth: '2px'
                    }}
                  >
                    Strukturierte Ansicht
                  </button>
                  <button
                    type="button"
                    className="brutal-btn"
                    onClick={() => setViewModeForContainer(container.id, 'json')}
                    style={{
                      padding: '0.25rem 0.75rem',
                      fontSize: '0.75rem',
                      background: viewMode === 'json' ? 'var(--accent-teal)' : '#fff',
                      boxShadow: '2px 2px 0px #000',
                      borderWidth: '2px'
                    }}
                  >
                    Raw JSON
                  </button>
                </div>

                {/* Rendering logic based on selected sub-tab */}
                {viewMode === 'details' ? (
                  container.id === 'U_FLEX' ? (
                    <UFlexDetails containerData={container.container_data} />
                  ) : (
                    <GenericContainerDetails data={container.container_data} />
                  )
                ) : (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.5rem' }}>
                      <button
                        type="button"
                        className="brutal-btn"
                        onClick={() => copyToClipboard(container.id, JSON.stringify(container.container_data, null, 2))}
                        style={{
                          padding: '0.25rem 0.5rem',
                          fontSize: '0.7rem',
                          boxShadow: '2px 2px 0px #000',
                          borderWidth: '2px',
                          background: '#fff'
                        }}
                      >
                        {isCopied ? <Check size={12} /> : <Copy size={12} />}
                        {isCopied ? 'Kopiert' : 'JSON kopieren'}
                      </button>
                    </div>
                    <pre className="brutal-code">{JSON.stringify(container.container_data, null, 2)}</pre>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}
