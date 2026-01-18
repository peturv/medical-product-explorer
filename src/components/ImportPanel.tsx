'use client';

import { useState } from 'react';

interface ImportPanelProps {
  onImportSuccess?: () => void;
}

export default function ImportPanel({ onImportSuccess }: ImportPanelProps) {
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [substanceData, setSubstanceData] = useState({
    id: '',
    name: '',
    code: '',
    description: '',
  });
  const [productData, setProductData] = useState({
    id: '',
    name: '',
    code: '',
    description: '',
    substances: '',
  });

  const handleImportSubstance = async (e: React.FormEvent) => {
    e.preventDefault();
    setImporting(true);
    setMessage(null);

    try {
      const response = await fetch('/api/substances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(substanceData),
      });

      if (!response.ok) {
        throw new Error('Failed to import substance');
      }

      setMessage('Substance imported successfully!');
      setSubstanceData({ id: '', name: '', code: '', description: '' });
      onImportSuccess?.();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Import failed');
    } finally {
      setImporting(false);
    }
  };

  const handleImportProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setImporting(true);
    setMessage(null);

    try {
      const substances = productData.substances
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);

      const response = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...productData,
          substances,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to import product');
      }

      setMessage('Product imported successfully!');
      setProductData({ id: '', name: '', code: '', description: '', substances: '' });
      onImportSuccess?.();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Import failed');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div>
        <h2 style={{ marginBottom: '1rem' }}>Import Substance</h2>
        <form onSubmit={handleImportSubstance} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <input
            type="text"
            placeholder="ID"
            value={substanceData.id}
            onChange={(e) => setSubstanceData({ ...substanceData, id: e.target.value })}
            required
            style={{ padding: '0.5rem' }}
          />
          <input
            type="text"
            placeholder="Name"
            value={substanceData.name}
            onChange={(e) => setSubstanceData({ ...substanceData, name: e.target.value })}
            required
            style={{ padding: '0.5rem' }}
          />
          <input
            type="text"
            placeholder="Code (optional)"
            value={substanceData.code}
            onChange={(e) => setSubstanceData({ ...substanceData, code: e.target.value })}
            style={{ padding: '0.5rem' }}
          />
          <textarea
            placeholder="Description (optional)"
            value={substanceData.description}
            onChange={(e) => setSubstanceData({ ...substanceData, description: e.target.value })}
            style={{ padding: '0.5rem', minHeight: '80px' }}
          />
          <button type="submit" disabled={importing} style={{ padding: '0.5rem', marginTop: '0.5rem' }}>
            {importing ? 'Importing...' : 'Import Substance'}
          </button>
        </form>
      </div>

      <div>
        <h2 style={{ marginBottom: '1rem' }}>Import Product</h2>
        <form onSubmit={handleImportProduct} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <input
            type="text"
            placeholder="ID"
            value={productData.id}
            onChange={(e) => setProductData({ ...productData, id: e.target.value })}
            required
            style={{ padding: '0.5rem' }}
          />
          <input
            type="text"
            placeholder="Name"
            value={productData.name}
            onChange={(e) => setProductData({ ...productData, name: e.target.value })}
            required
            style={{ padding: '0.5rem' }}
          />
          <input
            type="text"
            placeholder="Code (optional)"
            value={productData.code}
            onChange={(e) => setProductData({ ...productData, code: e.target.value })}
            style={{ padding: '0.5rem' }}
          />
          <textarea
            placeholder="Description (optional)"
            value={productData.description}
            onChange={(e) => setProductData({ ...productData, description: e.target.value })}
            style={{ padding: '0.5rem', minHeight: '80px' }}
          />
          <input
            type="text"
            placeholder="Substance IDs (comma-separated)"
            value={productData.substances}
            onChange={(e) => setProductData({ ...productData, substances: e.target.value })}
            style={{ padding: '0.5rem' }}
          />
          <button type="submit" disabled={importing} style={{ padding: '0.5rem', marginTop: '0.5rem' }}>
            {importing ? 'Importing...' : 'Import Product'}
          </button>
        </form>
      </div>

      {message && (
        <div style={{ padding: '0.5rem', backgroundColor: message.includes('success') ? '#d4edda' : '#f8d7da', borderRadius: '4px' }}>
          {message}
        </div>
      )}
    </div>
  );
}
