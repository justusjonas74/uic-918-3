'use client';

import { Award } from 'lucide-react';
import Link from 'next/link';
import type React from 'react';
import { useState } from 'react';
import { ContainerAccordion } from './components/ContainerAccordion';
import { DecodeStatusPanel } from './components/DecodeStatusPanel';
import { SignatureCard } from './components/SignatureCard';
import { TicketSummary } from './components/TicketSummary';
import type { DecodedTicket, InputTab } from './components/types';
import { UploadPanel } from './components/UploadPanel';

export default function Home() {
  const [activeTab, setActiveTab] = useState<InputTab>('hex');
  const [hexInput, setHexInput] = useState<string>('');

  // File upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);

  // Decoded response state
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DecodedTicket | null>(null);

  const handleTabChange = (tab: InputTab) => {
    setActiveTab(tab);
    setError(null);
  };

  const handleFileProcessed = (file: File, preview: string) => {
    setSelectedFile(file);
    setFilePreview(preview);
    setError(null);
  };

  // Clear all states
  const resetForm = () => {
    setHexInput('');
    setSelectedFile(null);
    setFilePreview(null);
    setResult(null);
    setError(null);
  };

  // Send request to API route
  const handleDecode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);

    try {
      let payload = {};
      if (activeTab === 'hex') {
        if (!hexInput.trim()) {
          throw new Error('Bitte gib einen Hex-String ein.');
        }
        payload = { type: 'hex', data: hexInput };
      } else {
        if (!filePreview) {
          throw new Error('Bitte lade ein Bild des Aztec-Barcodes hoch.');
        }
        payload = { type: 'image', data: filePreview };
      }

      const response = await fetch('/api/decode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Fehler beim Dekodieren der Daten.');
      }

      setResult(data.result);
    } catch (err: any) {
      setError(err.message || 'Ein unbekannter Fehler ist aufgetreten.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {/* Title Header */}
      <header
        className="brutal-card"
        style={{ background: 'var(--accent-yellow)', margin: '2rem 0', padding: '1.5rem', textAlign: 'center' }}
      >
        <h1
          style={{
            fontSize: '2.5rem',
            fontWeight: 900,
            textTransform: 'uppercase',
            letterSpacing: '-0.05em',
            lineHeight: 1
          }}
        >
          UIC 918 Barcode Decoder
        </h1>
        <p style={{ marginTop: '0.5rem', fontSize: '1.1rem', fontWeight: 700 }}>
          [ WEB-APP ZUM ENTSCHLÜSSELN VON BAHN-TICKETS ]
        </p>
        <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'center' }}>
          <Link
            href="/certs"
            className="brutal-btn brutal-btn-teal"
            style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
          >
            <Award size={16} />
            Zertifikate verwalten
          </Link>
        </div>
      </header>

      {/* Main Responsive Grid */}
      <div className="brutal-grid">
        {/* Left Column: Input Forms */}
        <UploadPanel
          activeTab={activeTab}
          hexInput={hexInput}
          selectedFile={selectedFile}
          filePreview={filePreview}
          loading={loading}
          onTabChange={handleTabChange}
          onHexChange={setHexInput}
          onFileProcessed={handleFileProcessed}
          onFileError={setError}
          onSubmit={handleDecode}
          onReset={resetForm}
        />

        {/* Right Column: Decoding Output Results */}
        <div>
          <DecodeStatusPanel loading={loading} error={error} hasResult={result !== null} />

          {/* Result Output */}
          {result && (
            <div>
              <SignatureCard
                isSignatureValid={result.isSignatureValid}
                validityOfSignature={result.validityOfSignature}
                rics={result.header.rics}
                keyId={result.header.key_id}
              />
              <TicketSummary ticket={result} />
              <ContainerAccordion containers={result.ticketContainers} />
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer
        style={{
          marginTop: '4rem',
          borderTop: '4px solid #000',
          padding: '2rem 0',
          textAlign: 'center',
          fontSize: '0.8rem'
        }}
      >
        <p style={{ fontWeight: 800 }}>
          UIC 918-3 Barcode Decoder &bull; {new Date().getFullYear()} Francis Doege & Contributors
        </p>
        <p style={{ color: '#666', marginTop: '0.25rem' }}>
          Ausführung in Docker &bull; Spezifikation Version 3 &bull; Open Source MIT
        </p>
      </footer>
    </div>
  );
}
