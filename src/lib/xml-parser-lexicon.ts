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
 * Detect the root element type of a parsed XML
 */
export function detectRootElement(parsed: any): 'commonLexicon' | 'interchange-substance-groups' | 'interchange-pharmform-groups' | 'interchange-strength-groups' | 'organizations' | 'unknown' {
  if (isCommonLexicon(parsed)) {
    return 'commonLexicon';
  }
  
  if (parsed['interchange-substance-groups'] !== undefined || parsed['interchange-substance-group'] !== undefined) {
    return 'interchange-substance-groups';
  }
  
  if (parsed['interchange-pharmform-groups'] !== undefined || parsed['interchange-pharmform-group'] !== undefined) {
    return 'interchange-pharmform-groups';
  }
  
  if (parsed['interchange-strength-groups'] !== undefined || parsed['interchange-strength-group'] !== undefined) {
    return 'interchange-strength-groups';
  }
  
  if (parsed.organizations !== undefined || parsed.organization !== undefined) {
    return 'organizations';
  }
  
  return 'unknown';
}

/**
 * Parse XML file and detect root element type
 */
export function parseXmlAndDetectRoot(filePath: string): { rootType: string; parsed: any } {
  const xmlContent = readFileSync(filePath, 'utf-8');
  const parsed = parser.parse(xmlContent);
  const rootType = detectRootElement(parsed);
  return { rootType, parsed };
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
