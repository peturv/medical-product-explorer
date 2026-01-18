/**
 * XML parsing utilities for SEnsl code systems
 */

import { XMLParser } from 'fast-xml-parser';
import { CodeSystemType, ConceptType, DesignationType } from '@/types/sensl-codesystem';
import { readFileSync } from 'fs';
import { join } from 'path';

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  parseAttributeValue: true,
  trimValues: true,
  parseTrueNumberOnly: false,
});

/**
 * Parse XML file and convert to CodeSystemType
 */
export function parseCodeSystemXml(filePath: string): CodeSystemType {
  const xmlContent = readFileSync(filePath, 'utf-8');
  const parsed = parser.parse(xmlContent);

  // Handle namespace - the root element might be in a namespace
  const codesystem = parsed.codesystem || parsed['codesystem:codesystem'] || parsed;

  // Extract attributes (name and reference are attributes on the codesystem element)
  const name = codesystem['@_name'] || codesystem.name;
  const reference = codesystem['@_reference'] || codesystem.reference;

  // Parse concepts
  const concepts = parseConcepts(codesystem.concepts);

  return {
    name: name || '',
    reference: reference,
    concepts: {
      concept: concepts,
    },
  };
}

/**
 * Parse concepts from XML structure
 */
function parseConcepts(conceptsXml: any): ConceptType[] {
  if (!conceptsXml || !conceptsXml.concept) {
    return [];
  }

  // Handle both single concept and array of concepts
  const conceptArray = Array.isArray(conceptsXml.concept) 
    ? conceptsXml.concept 
    : [conceptsXml.concept];

  return conceptArray.map((concept: any): ConceptType => {
    // Attributes are prefixed with @_
    // Ensure code is always a string, even if parser converted it to a number
    const code = String(concept['@_code'] || concept.code || '');
    const fromDate = concept['@_fromDate'] || concept.fromDate;
    const throughDate = concept['@_throughDate'] || concept.throughDate;

    // Parse designations
    const designations = parseDesignations(concept.designations);

    return {
      code: code,
      fromDate: fromDate,
      throughDate: throughDate,
      designations: {
        designation: designations,
      },
    };
  });
}

/**
 * Parse designations from XML structure
 */
function parseDesignations(designationsXml: any): DesignationType[] {
  if (!designationsXml || !designationsXml.designation) {
    return [];
  }

  // Handle both single designation and array of designations
  const designationArray = Array.isArray(designationsXml.designation)
    ? designationsXml.designation
    : [designationsXml.designation];

  return designationArray.map((designation: any): DesignationType => {
    // Language is an attribute, value is the text content
    const language = designation['@_language'] || designation.language;
    const value = designation['#text'] || designation.value || '';

    return {
      language: language || '',
      value: typeof value === 'string' ? value : String(value),
    };
  });
}

/**
 * Read and parse a code system XML file from the data_sources directory
 */
export function readCodeSystemFromDataSources(filename: string): CodeSystemType {
  const filePath = join(process.cwd(), 'data_sources', 'sensl-v2.0', 'codesystems', filename);
  return parseCodeSystemXml(filePath);
}
