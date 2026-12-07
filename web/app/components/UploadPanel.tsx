'use client';

import { Binary, RefreshCw, Upload } from 'lucide-react';
import type React from 'react';
import { useRef, useState } from 'react';
import type { InputTab } from './types';

interface UploadPanelProps {
  activeTab: InputTab;
  hexInput: string;
  selectedFile: File | null;
  filePreview: string | null;
  loading: boolean;
  onTabChange: (tab: InputTab) => void;
  onHexChange: (value: string) => void;
  onFileProcessed: (file: File, preview: string) => void;
  onFileError: (message: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onReset: () => void;
}

export function UploadPanel({
  activeTab,
  hexInput,
  selectedFile,
  filePreview,
  loading,
  onTabChange,
  onHexChange,
  onFileProcessed,
  onFileError,
  onSubmit,
  onReset
}: UploadPanelProps) {
  const [dragActive, setDragActive] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = (file: File) => {
    // Only accept image files
    if (!file.type.startsWith('image/')) {
      onFileError('Bitte lade nur Bilddateien (PNG, JPG, JPEG) hoch.');
      return;
    }

    // Create base64 preview
    const reader = new FileReader();
    reader.onloadend = () => {
      onFileProcessed(file, reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files?.[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleReset = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onReset();
  };

  return (
    <div>
      {/* Tab Selection */}
      <div className="brutal-tab-container">
        <button
          type="button"
          className={`brutal-tab ${activeTab === 'hex' ? 'active' : ''}`}
          onClick={() => onTabChange('hex')}
        >
          <Binary size={16} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'text-bottom' }} />
          Hex-Daten
        </button>
        <button
          type="button"
          className={`brutal-tab ${activeTab === 'upload' ? 'active' : ''}`}
          onClick={() => onTabChange('upload')}
        >
          <Upload size={16} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'text-bottom' }} />
          Bild-Upload
        </button>
      </div>

      {/* Form Card */}
      <div className="brutal-card">
        <form onSubmit={onSubmit}>
          {activeTab === 'hex' ? (
            <div>
              <label
                htmlFor="hex-input"
                style={{ display: 'block', fontWeight: 900, marginBottom: '0.5rem', textTransform: 'uppercase' }}
              >
                Raw Hex-Daten eingeben:
              </label>
              <textarea
                id="hex-input"
                className="brutal-input"
                rows={10}
                placeholder="z.B. 23555430323336333444545830336889AC..."
                value={hexInput}
                onChange={(e) => onHexChange(e.target.value)}
                style={{ resize: 'vertical', fontFamily: 'monospace' }}
              />
              <p style={{ fontSize: '0.8rem', marginTop: '0.5rem', color: '#555' }}>
                Tipp: Der Hex-String muss mit dem Ticket-Header beginnen (z.B. `#UT02`, welches in Hex `2355543032`
                ist).
              </p>
            </div>
          ) : (
            <div>
              <label
                htmlFor="barcode-file-input"
                style={{ display: 'block', fontWeight: 900, marginBottom: '0.5rem', textTransform: 'uppercase' }}
              >
                Aztec-Barcode Bild hochladen:
              </label>

              <input
                id="barcode-file-input"
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/*"
                style={{ display: 'none' }}
              />
              <button
                type="button"
                className="brutal-input"
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                style={{
                  borderStyle: dragActive ? 'solid' : 'dashed',
                  borderColor: dragActive ? 'var(--accent-pink)' : '#000',
                  padding: '2.5rem 1.5rem',
                  textAlign: 'center',
                  cursor: 'pointer',
                  background: dragActive ? '#fff9fa' : '#fff',
                  minHeight: '200px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center'
                }}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={48} style={{ marginBottom: '1rem' }} />
                <span style={{ display: 'block', fontWeight: 800 }}>Drag &amp; Drop die Bilddatei hierher</span>
                <span style={{ display: 'block', fontSize: '0.8rem', marginTop: '0.25rem', color: '#666' }}>
                  oder klicke zum Auswählen (PNG, JPG, JPEG)
                </span>
              </button>

              {/* Image Preview */}
              {filePreview && (
                <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
                  <div
                    style={{
                      fontWeight: 800,
                      marginBottom: '0.5rem',
                      fontSize: '0.9rem',
                      textTransform: 'uppercase'
                    }}
                  >
                    Ausgewähltes Bild:
                  </div>
                  <div
                    style={{
                      border: '2px solid #000',
                      display: 'inline-block',
                      padding: '0.5rem',
                      background: '#fff'
                    }}
                  >
                    <img
                      src={filePreview}
                      alt="Barcode-Vorschau"
                      style={{ maxHeight: '150px', maxWidth: '100%', objectFit: 'contain' }}
                    />
                  </div>
                  <div style={{ fontSize: '0.8rem', marginTop: '0.25rem', color: '#333' }}>
                    {selectedFile?.name} ({(selectedFile ? selectedFile.size / 1024 : 0).toFixed(1)} KB)
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
            <button
              type="submit"
              className="brutal-btn"
              disabled={loading}
              style={{ flex: 1, justifyContent: 'center' }}
            >
              {loading ? (
                <>
                  <RefreshCw className="animate-spin" size={18} />
                  Dekodiere...
                </>
              ) : (
                <>
                  <Binary size={18} />
                  Entschlüsseln
                </>
              )}
            </button>
            {(hexInput || selectedFile) && (
              <button
                type="button"
                onClick={handleReset}
                className="brutal-btn brutal-btn-pink"
                style={{ padding: '0.75rem 1rem' }}
              >
                Clear
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
