/**
 * Common XML parser configuration for fast-xml-parser
 * 
 * We disable all automatic type conversions and handle them manually as needed.
 * This ensures data integrity and respects the actual data types from the schema.
 */

import { X2jOptions } from 'fast-xml-parser';

/**
 * Base parser configuration shared across all parsers
 * All type conversions are disabled - we handle conversions manually when needed
 */
export const baseParserConfig: X2jOptions = {
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  parseAttributeValue: false, // Don't auto-convert attribute values
  parseTagValue: false, // Don't auto-convert tag text values
  trimValues: true,
  removeNSPrefix: true,
};
