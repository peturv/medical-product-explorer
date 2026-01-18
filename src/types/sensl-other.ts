/**
 * TypeScript interfaces for SEnsl-other-v3.0.xsd schema
 * Namespace: http://www.mpa.se/nsl/other/v3
 */

import type { Envelope } from './envelope';

// Yes/No Type (enumeration)
export type YesNoType = 'Y' | 'N';

// LV ID Type (18 characters exactly)
export type LvidType = string; // 18 characters: "ID" prefix + 16 character LV-id

// Coding Type
export interface CodingType {
  code: string;
  codeSystem: string;
}

// Recommended Name Type
export interface RecommendedNameType {
  name: string; // max 1000 characters
  recommendedNameClass: CodingType;
}

// Substance-Substance Relation Type
export interface SubstanceSubstanceRelationType {
  relatedSeNSLid: LvidType;
  substSubstRelation: CodingType;
}

// NSL Substance Type
export interface NSLSubstanceType {
  seNSLid: LvidType;
  recommendedName: RecommendedNameType[];
  narcoticClass?: CodingType;
  biologicalSubstancePharmaceuticalLegislation: YesNoType;
  substanceSubstanceRelation?: SubstanceSubstanceRelationType[];
}

// Envelope (root element)
// Note: XML uses <NSL_Substance> element name
export type SEnslOtherEnvelope = Envelope<{
  NSL_Substance: NSLSubstanceType[];
}>;
