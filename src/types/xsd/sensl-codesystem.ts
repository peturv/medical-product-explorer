/**
 * TypeScript interfaces for SEnsl-codesystem-v1.0.xsd schema
 * Namespace: http://www.mpa.se/nsl/codesystem/v1
 */

// Text Type (max 1000 characters)
export type TextType = string;

// Designation Type
export interface DesignationType {
  language: string; // xs:language format (e.g., "en", "sv")
  value: TextType;
}

// Designations Type
export interface DesignationsType {
  designation: DesignationType[];
}

// Concept Type
export interface ConceptType {
  code: string; // min 1, max 32 characters
  fromDate?: string; // xs:date format (YYYY-MM-DD)
  throughDate?: string; // xs:date format (YYYY-MM-DD)
  designations: DesignationsType;
}

// Code System Type
export interface CodeSystemType {
  name: string; // max 500 characters
  reference?: string;
  concepts: {
    concept: ConceptType[];
  };
}

// Root element (XML uses <codesystem> as root)
export interface CodeSystemRoot {
  codesystem: CodeSystemType;
}

// Alternative: Direct code system type (for when parsing XML directly)
export type CodeSystem = CodeSystemType;
