'use client';

import { useEffect, useRef } from 'react';
import { Network, DataSet, DataSetNodes, DataSetEdges } from 'vis-network/standalone';

interface GraphVisualizationProps {
  data: {
    nodes: Array<{ id: string; labels: string[]; properties: any }>;
    relationships: Array<{ start: string; end: string; type: string; properties: any }>;
  };
}

export default function GraphVisualization({ data }: GraphVisualizationProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const networkRef = useRef<Network | null>(null);

  useEffect(() => {
    if (!containerRef.current || !data) return;

    // Transform Neo4j data to vis-network format
    const nodes = new DataSet(
      data.nodes.map((node) => {
        const label = node.properties.name || node.properties.id || node.id;
        const type = node.labels[0]?.toLowerCase() || 'unknown';
        
        return {
          id: node.id,
          label: label,
          color: type === 'substance' ? '#4CAF50' : '#2196F3',
          shape: type === 'substance' ? 'box' : 'ellipse',
          font: { size: 14 },
        };
      }) as DataSetNodes
    );

    const edges = new DataSet(
      data.relationships.map((rel, index) => ({
        id: `${rel.start}-${rel.end}-${index}`,
        from: rel.start,
        to: rel.end,
        label: rel.type,
        arrows: 'to',
        color: { color: '#848484' },
      })) as DataSetEdges
    );

    const networkData = { nodes, edges };

    const options = {
      nodes: {
        borderWidth: 2,
        shadow: true,
      },
      edges: {
        width: 2,
        shadow: true,
        smooth: {
          type: 'continuous',
        },
      },
      physics: {
        enabled: true,
        stabilization: {
          iterations: 200,
        },
      },
      interaction: {
        hover: true,
        tooltipDelay: 200,
      },
    };

    const network = new Network(containerRef.current, networkData, options);
    networkRef.current = network;

    return () => {
      if (networkRef.current) {
        networkRef.current.destroy();
        networkRef.current = null;
      }
    };
  }, [data]);

  return (
    <div>
      <h2 style={{ marginBottom: '1rem' }}>Graph Visualization</h2>
      <div
        ref={containerRef}
        style={{
          width: '100%',
          height: '600px',
          border: '1px solid #ddd',
          borderRadius: '4px',
          backgroundColor: '#f9f9f9',
        }}
      />
    </div>
  );
}
