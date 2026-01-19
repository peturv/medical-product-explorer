/**
 * XML parsing utilities for NPL lexicon files
 */

import { XMLParser } from 'fast-xml-parser';
import { CommonLexicon } from '@/types/npl-lexicon';
import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  parseAttributeValue: true,
  parseTagValue: false, // Don't parse tag text values as numbers/booleans to preserve strings like "001"
  trimValues: true,
  removeNSPrefix: true,
});

/**
 * Check if the root element of a parsed XML is commonLexicon
 */
function isCommonLexicon(parsed: any): boolean {
  // If parsed has commonLexicon as a key, it's wrapped
  if (parsed.commonLexicon !== undefined) {
    return true;
  }
  
  // If parsed has both commonHeader and commonTerm, it's the root commonLexicon element
  if (parsed.commonHeader !== undefined && (parsed.commonTerm !== undefined || Array.isArray(parsed.commonTerm))) {
    return true;
  }
  
  return false;
}

/**
 * Parse NPL lexicon XML file and convert to CommonLexicon
 * Returns null if the root element is not commonLexicon
 */
export function parseLexiconXml(filePath: string): CommonLexicon | null {
  const xmlContent = readFileSync(filePath, 'utf-8');
  const parsed = parser.parse(xmlContent);

  // Check if root element is commonLexicon
  if (!isCommonLexicon(parsed)) {
    return null;
  }

  // Handle namespace - commonLexicon is the root element
  const commonLexicon = parsed.commonLexicon || parsed;

  return commonLexicon as CommonLexicon;
}

/**
 * Read and parse a lexicon XML file from the Lexicondata directory
 * Returns null if the root element is not commonLexicon
 */
export function readLexiconFromDataSources(filename: string): CommonLexicon | null {
  const filePath = join(process.cwd(), 'data_sources', '2026-01-18_Total_NPL', 'Lexicondata', filename);
  return parseLexiconXml(filePath);
}

/**
 * Get all XML files in the Lexicondata directory
 */
export function getLexiconFiles(): string[] {
  const lexiconDataPath = join(process.cwd(), 'data_sources', '2026-01-18_Total_NPL', 'Lexicondata');
  const files = readdirSync(lexiconDataPath);
  return files.filter((file: string) => file.endsWith('.xml')).sort();
}
