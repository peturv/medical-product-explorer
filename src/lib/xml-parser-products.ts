/**
 * XML parsing utilities for NPL product files
 */

import { XMLParser } from 'fast-xml-parser';
import { MedProd } from '@/types/npl-product';
import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  parseAttributeValue: true,
  trimValues: true,
  removeNSPrefix: true,
});

/**
 * Parse NPL product XML file and convert to MedProd
 */
export function parseNplProductXml(filePath: string): MedProd {
  const xmlContent = readFileSync(filePath, 'utf-8');
  const parsed = parser.parse(xmlContent);

  // Handle namespace - medprod is the root element
  const medprod = parsed.medprod || parsed;

  return medprod as MedProd;
}

/**
 * Read and parse a product XML file from the Productdata directory
 */
export function readProductFromDataSources(filename: string): MedProd {
  const filePath = join(process.cwd(), 'data_sources', '2026-01-18_Total_NPL', 'Productdata', filename);
  return parseNplProductXml(filePath);
}

/**
 * Get all XML files in the Productdata directory
 */
export function getProductFiles(): string[] {
  const productDataPath = join(process.cwd(), 'data_sources', '2026-01-18_Total_NPL', 'Productdata');
  const files = readdirSync(productDataPath);
  return files.filter((file: string) => file.endsWith('.xml')).sort();
}
