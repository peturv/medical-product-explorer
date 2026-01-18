'use client';

import { useEffect, useState } from 'react';
import GraphVisualization from '@/components/GraphVisualization';
import ImportPanel from '@/components/ImportPanel';

export default function Home() {
  const [graphData, setGraphData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchGraphData = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/graph');
      if (!response.ok) {
        throw new Error('Failed to fetch graph data');
      }
      const data = await response.json();
      setGraphData(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGraphData();
  }, []);

  return (
    <main style={{ padding: '2rem', minHeight: '100vh' }}>
      <h1 style={{ marginBottom: '2rem' }}>Medical Substances Graph</h1>
      
      <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
        <div style={{ flex: '1', minWidth: '300px' }}>
          <ImportPanel onImportSuccess={fetchGraphData} />
        </div>
        
        <div style={{ flex: '2', minWidth: '600px' }}>
          {loading && <p>Loading graph data...</p>}
          {error && <p style={{ color: 'red' }}>Error: {error}</p>}
          {graphData && !loading && (
            <GraphVisualization data={graphData} />
          )}
        </div>
      </div>
    </main>
  );
}
