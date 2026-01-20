/**
 * TypeScript interfaces for SEnsl-ssi-v1.4.xsd schema
 * Namespace: http://www.mpa.se/nsl/ssi/v1
 */

import type { Envelope } from './envelope';

// Controlled Vocabulary Type - used throughout the schema
export interface CvType {
  termId?: string; // 12 characters exactly
  termRevisionNum?: number; // min: 1
  termLang?: string; // 2 characters exactly
  termEnglishEquiv?: string; // max 250 characters
  value: string; // max 250 characters
}

// Reference Source Type
export interface ReferenceSourceType {
  referenceSourceTypeCv: CvType;
}

// Official Name Type
export interface OfficialNameType {
  officialNameTypeCv: CvType;
  officialNameStatusCv: CvType;
}

// Name Type
export interface NameType {
  substanceName: string; // max 4000 characters
  substanceNameTypeCv: CvType;
  languageCv: string; // max 3 characters
  officialNames?: {
    officialName: OfficialNameType[];
  };
}

// Code Type
export interface CodeType {
  code: string; // max 500 characters
  codeSystemCv: CvType;
  codeSystemStatusCv: CvType;
}

// Version Type
export interface VersionType {
  effectiveDate: string; // xs:date format (YYYY-MM-DD)
}

// Substance Classification Subtype
export interface SubstanceClassificationSubType {
  substanceClassificationSubtypeCv: CvType;
}

// Substance Classification Type
export interface SubstanceClassificationType {
  substanceClassificationCv?: CvType;
  substanceClassificationTypeCv?: CvType;
  substanceClassificationSubtypes?: {
    substanceClassificationSubtype: SubstanceClassificationSubType[];
  };
}

// Reference Information Type
export interface ReferenceInformationType {
  comment?: string; // max 4000 characters
  substanceClassifications?: {
    substanceClassification?: SubstanceClassificationType;
  };
}

// Common (substance common information)
export interface SubstanceCommon {
  substanceId?: string; // max 12 characters
//  substanceClassificationCv?: CvType;
  substanceNames: {
    substanceName: NameType[];
  };
  substanceCodes?: {
    substanceCode: CodeType[];
  };
  versions: {
    version: VersionType[];
  };
  referenceInformation?: ReferenceInformationType;
}

// Substance (root element)
export interface Substance {
  common: SubstanceCommon;
}

// Envelope (root element)
export type SEnslSsiEnvelope = Envelope<{
  substance: Substance[];
}>;
