/**
 * XML parsing utilities for NPL interchange group files
 */

import { XMLParser } from 'fast-xml-parser';
import {
  InterchangeSubstanceGroups,
  InterchangePharmformGroups,
  InterchangeStrengthGroups,
} from '@/types/npl-interchange';
import { readFileSync } from 'fs';
import { join } from 'path';

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  parseAttributeValue: false, // Keep IDs as strings
  parseTagValue: false, // Keep all values as strings
  trimValues: true,
  removeNSPrefix: true,
});

/**
 * Parse interchange-substance-group XML file
 */
export function parseInterchangeSubstanceGroupsXml(filePath: string): InterchangeSubstanceGroups {
  const xmlContent = readFileSync(filePath, 'utf-8');
  const parsed = parser.parse(xmlContent);
  
  // Handle namespace - root element is interchange-substance-groups
  const root = parsed['interchange-substance-groups'] || parsed;
  
  return root as InterchangeSubstanceGroups;
}

/**
 * Parse interchange-pharmform-group XML file
 */
export function parseInterchangePharmformGroupsXml(filePath: string): InterchangePharmformGroups {
  const xmlContent = readFileSync(filePath, 'utf-8');
  const parsed = parser.parse(xmlContent);
  
  // Handle namespace - root element is interchange-pharmform-groups
  const root = parsed['interchange-pharmform-groups'] || parsed;
  
  return root as InterchangePharmformGroups;
}

/**
 * Parse interchange-strength-group XML file
 */
export function parseInterchangeStrengthGroupsXml(filePath: string): InterchangeStrengthGroups {
  const xmlContent = readFileSync(filePath, 'utf-8');
  const parsed = parser.parse(xmlContent);
  
  // Handle namespace - root element is interchange-strength-groups
  const root = parsed['interchange-strength-groups'] || parsed;
  
  return root as InterchangeStrengthGroups;
}

/**
 * Parse interchange file from file path (used during lexicon import)
 */
export function parseInterchangeFromFile(filePath: string, rootType: string): InterchangeSubstanceGroups | InterchangePharmformGroups | InterchangeStrengthGroups | null {
  switch (rootType) {
    case 'interchange-substance-groups':
      return parseInterchangeSubstanceGroupsXml(filePath);
    case 'interchange-pharmform-groups':
      return parseInterchangePharmformGroupsXml(filePath);
    case 'interchange-strength-groups':
      return parseInterchangeStrengthGroupsXml(filePath);
    default:
      return null;
  }
}

/**
 * Read and parse interchange files from the Lexicondata directory
 */
export function readInterchangeSubstanceGroupsFromDataSources(): InterchangeSubstanceGroups {
  const filePath = join(process.cwd(), 'data_sources', '2026-01-18_Total_NPL', 'Lexicondata', 'interchange-substance-group.xml');
  return parseInterchangeSubstanceGroupsXml(filePath);
}

export function readInterchangePharmformGroupsFromDataSources(): InterchangePharmformGroups {
  const filePath = join(process.cwd(), 'data_sources', '2026-01-18_Total_NPL', 'Lexicondata', 'interchange-pharmform-group.xml');
  return parseInterchangePharmformGroupsXml(filePath);
}

export function readInterchangeStrengthGroupsFromDataSources(): InterchangeStrengthGroups {
  const filePath = join(process.cwd(), 'data_sources', '2026-01-18_Total_NPL', 'Lexicondata', 'interchange-strength-group.xml');
  return parseInterchangeStrengthGroupsXml(filePath);
}
