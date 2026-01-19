/**
 * XML parsing utilities for SEnsl substance files
 */

import { XMLParser } from 'fast-xml-parser';
import { SEnslOtherEnvelope, NSLSubstanceType, RecommendedNameType, SubstanceSubstanceRelationType } from '@/types/sensl-other';
import { readFileSync } from 'fs';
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
 * Parse SEnsl-other XML file and convert to SEnslOtherEnvelope
 */
export function parseSEnslOtherXml(filePath: string): SEnslOtherEnvelope {
  const xmlContent = readFileSync(filePath, 'utf-8');
  const parsed = parser.parse(xmlContent);

  // Handle namespace - envelope is the root element
  const envelope = parsed.envelope || parsed;

  // Extract timestamp
  const timestamp = envelope['@_timestamp'] || envelope.timestamp;

  // Parse NSL_Substance elements
  const substances = parseNSLSubstances(envelope.NSL_Substance || envelope['NSL_Substance'] || []);

  return {
    timestamp: timestamp || '',
    NSL_Substance: substances,
  };
}

/**
 * Parse NSL_Substance elements from XML structure
 */
function parseNSLSubstances(substancesXml: any): NSLSubstanceType[] {
  if (!substancesXml) {
    return [];
  }

  // Handle both single substance and array of substances
  const substanceArray = Array.isArray(substancesXml)
    ? substancesXml
    : [substancesXml];

  return substanceArray.map((substance: any): NSLSubstanceType => {
    // SeNSLid is a text element
    const seNSLid = getTextContent(substance.SeNSLid) || '';

    // Parse recommended names
    const recommendedNames = parseRecommendedNames(substance.RecommendedName);

    // Parse narcotic class (optional) - has code and codeSystem attributes
    const narcoticClass = substance.NarcoticClass
      ? {
          code: substance.NarcoticClass['@_code'] || substance.NarcoticClass.code || '',
          codeSystem: substance.NarcoticClass['@_codeSystem'] || substance.NarcoticClass.codeSystem || '',
        }
      : undefined;

    // Parse biological substance flag - text content
    const biologicalSubstance = (getTextContent(substance.BiologicalSubstancePharmaceuticalLegislation) ||
      'N') as 'Y' | 'N';

    // Parse substance-substance relations (optional)
    const substanceRelations = parseSubstanceRelations(substance.SubstanceSubstanceRelation);

    return {
      seNSLid: seNSLid,
      recommendedName: recommendedNames,
      narcoticClass: narcoticClass,
      biologicalSubstancePharmaceuticalLegislation: biologicalSubstance,
      substanceSubstanceRelation: substanceRelations.length > 0 ? substanceRelations : undefined,
    };
  });
}

/**
 * Parse RecommendedName elements
 */
function parseRecommendedNames(recommendedNamesXml: any): RecommendedNameType[] {
  if (!recommendedNamesXml) {
    return [];
  }

  const nameArray = Array.isArray(recommendedNamesXml)
    ? recommendedNamesXml
    : [recommendedNamesXml];

  return nameArray.map((name: any): RecommendedNameType => {
    // Name is a text element
    const nameValue = getTextContent(name.Name) || '';
    const recommendedNameClass = {
      code: name.RecommendedNameClass?.['@_code'] || name.RecommendedNameClass?.code || '',
      codeSystem: name.RecommendedNameClass?.['@_codeSystem'] || name.RecommendedNameClass?.codeSystem || '',
    };

    return {
      name: nameValue,
      recommendedNameClass: recommendedNameClass,
    };
  });
}

/**
 * Parse SubstanceSubstanceRelation elements
 */
function parseSubstanceRelations(relationsXml: any): SubstanceSubstanceRelationType[] {
  if (!relationsXml) {
    return [];
  }

  const relationArray = Array.isArray(relationsXml)
    ? relationsXml
    : [relationsXml];

  return relationArray.map((relation: any): SubstanceSubstanceRelationType => {
    // RelatedSeNSLid is a text element
    const relatedSeNSLid = getTextContent(relation.RelatedSeNSLid) || '';
    const substSubstRelation = {
      code: relation.SubstSubstRelation?.['@_code'] || relation.SubstSubstRelation?.code || '',
      codeSystem: relation.SubstSubstRelation?.['@_codeSystem'] || relation.SubstSubstRelation?.codeSystem || '',
    };

    return {
      relatedSeNSLid: relatedSeNSLid,
      substSubstRelation: substSubstRelation,
    };
  });
}

/**
 * Helper function to extract text content from XML element
 * Handles both direct text and #text property
 */
function getTextContent(element: any): string {
  if (!element) return '';
  if (typeof element === 'string') return element;
  if (element['#text']) return element['#text'];
  if (element.text) return element.text;
  return '';
}

/**
 * Read and parse SEnsl_other.xml from the data_sources directory
 */
export function readSEnslOtherFromDataSources(): SEnslOtherEnvelope {
  const filePath = join(process.cwd(), 'data_sources', 'sensl-v2.0', 'SEnsl_other.xml');
  return parseSEnslOtherXml(filePath);
}
