/**
 * TypeScript interfaces for NPL interchange group files
 * Based on npl-interchange_3.0.xsd
 * Namespace: urn:schemas-npl:instance:3
 */

export interface InterchangeSubstanceGroup {
  '@_id': string; // 1-5 chars
  'interchange-substance-group-name': string;
}

export interface InterchangeSubstanceGroups {
  'interchange-substance-group': InterchangeSubstanceGroup | InterchangeSubstanceGroup[];
}

export interface InterchangePharmformGroup {
  '@_id': string; // 1-5 chars
  'interchange-pharmform-group-name': string;
  'interchange-substance-group': string; // References InterchangeSubstanceGroup by id
}

export interface InterchangePharmformGroups {
  'interchange-pharmform-group': InterchangePharmformGroup | InterchangePharmformGroup[];
}

export interface InterchangeStrengthGroup {
  '@_id': string; // 1-5 chars
  'interchange-strength-group-name': string;
  'interchange-pharmform-group': string; // References InterchangePharmformGroup by id
}

export interface InterchangeStrengthGroups {
  'interchange-strength-group': InterchangeStrengthGroup | InterchangeStrengthGroup[];
}
