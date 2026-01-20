/**
 * Main type exports for SEnsl schemas
 */

// Re-export all types from XSD schema files
export * from './xsd/envelope';
export * from './xsd/sensl-ssi';
export * from './xsd/sensl-other';
export * from './xsd/sensl-codesystem';

// Legacy types (keeping for backward compatibility with existing code)
export interface MedicalSubstance {
  id: string;
  name: string;
  code?: string;
  description?: string;
  properties?: Record<string, any>;
}

export interface MedicalProduct {
  id: string;
  name: string;
  code?: string;
  description?: string;
  substances?: string[]; // Array of substance IDs
  properties?: Record<string, any>;
}

// Graph node types for visualization
export interface GraphNode {
  id: string;
  label: string;
  type: 'substance' | 'product';
  properties?: Record<string, any>;
}

// Graph edge types for visualization
export interface GraphEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
  type?: string;
}

// Graph data structure
export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}
