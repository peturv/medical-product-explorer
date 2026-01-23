/**
 * XML parsing utilities for NPL product files
 */

import { XMLParser } from 'fast-xml-parser';
import { MedProd } from '@/types/xsd';
import { readFile } from 'fs/promises';
import { readdirSync } from 'fs';
import { join } from 'path';
import { baseParserConfig, folderNames } from '@/config';

const parser = new XMLParser(baseParserConfig);

/**
 * Parse NPL product XML file and convert to MedProd
 */
export async function parseNplProductXml(filePath: string): Promise<MedProd> {
  const xmlContent = await readFile(filePath, 'utf-8');
  const parsed = parser.parse(xmlContent);

  // Handle namespace - medprod is the root element
  const medprod = parsed.medprod || parsed;

  return medprod as MedProd;
}

/**
 * Read and parse a product XML file from the Productdata directory
 */
export async function readProductFromDataSources(filename: string): Promise<MedProd> {
  const filePath = join(process.cwd(), folderNames.data_sources, folderNames.npl, 'Productdata', filename);
  return await parseNplProductXml(filePath);
}

/**
 * Get all XML files in the Productdata directory
 */
export function getProductFiles(): string[] {
  const productDataPath = join(process.cwd(), folderNames.data_sources, folderNames.npl, 'Productdata');
  const files = readdirSync(productDataPath);
  return files.filter((file: string) => file.endsWith('.xml')).sort();
}
