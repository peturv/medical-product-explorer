/**
 * XML parsing utilities for NPL organization files
 */

import { XMLParser } from 'fast-xml-parser';
import { Organizations } from '@/types/npl-organization';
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
 * Parse organization XML file
 */
export function parseOrganizationsXml(filePath: string): Organizations {
  const xmlContent = readFileSync(filePath, 'utf-8');
  const parsed = parser.parse(xmlContent);
  
  // Handle namespace - root element is organizations
  const root = parsed.organizations || parsed;
  
  return root as Organizations;
}

/**
 * Parse organization file from file path (used during lexicon import)
 */
export function parseOrganizationsFromFile(filePath: string): Organizations {
  return parseOrganizationsXml(filePath);
}
