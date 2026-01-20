/**
 * XML parsing utilities for NPL organization files
 */

import { XMLParser } from 'fast-xml-parser';
import { NplOrganizations } from '@/types/xsd';
import { readFileSync } from 'fs';
import { baseParserConfig } from '@/config/xml-parser-config';

const parser = new XMLParser(baseParserConfig);

/**
 * Parse organization XML file
 */
export function parseOrganizationsXml(filePath: string): NplOrganizations {
  const xmlContent = readFileSync(filePath, 'utf-8');
  const parsed = parser.parse(xmlContent);
  
  // Handle namespace - root element is organizations
  const root = parsed.organizations || parsed;
  
  return root as NplOrganizations;
}

/**
 * Parse organization file from file path (used during lexicon import)
 */
export function parseOrganizationsFromFile(filePath: string): NplOrganizations {
  return parseOrganizationsXml(filePath);
}
