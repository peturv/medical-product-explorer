/**
 * TypeScript interfaces for NPL lexicon schema
 * Based on commonLexicon_5.2.xsd
 * Namespace: urn:schemas-npl:lexicon:5
 */

export interface CommonHeader {
  'lexicon-name': string; // 5-50 chars
  'lexicon-description': string; // 1-255 chars
}

export interface MpaId {
  '#text'?: string; // The text content (1-16 chars)
  '@_edqm-Id'?: string; // 1-16 chars
  '@_ehm-Id'?: string; // 1-32 chars
  '@_ema-Id'?: string; // 12 digits pattern
}

export interface TermName {
  '@_xml:lang': 'sv' | 'en';
  '@_v': string; // 1-500 chars
}

export interface ShortName {
  '@_xml:lang': 'sv' | 'en';
  '@_v': string; // 1-500 chars
}

export interface Status {
  '@_status-code': 'CURRENT' | 'NON_CURRENT' | 'NULLIFIED' | 'PROVISIONAL' | 'UNDER_CONSULTATION';
}

export interface CommonTerm {
  mpaId: MpaId;
  'term-name': TermName | TermName[];
  'short-name': ShortName | ShortName[];
  status: Status;
}

export interface CommonLexicon {
  commonHeader: CommonHeader;
  commonTerm: CommonTerm | CommonTerm[];
}
