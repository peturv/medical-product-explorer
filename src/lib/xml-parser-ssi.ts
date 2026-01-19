/**
 * XML parsing utilities for SEnsl SSI substance files
 */

import { XMLParser } from 'fast-xml-parser';
import { SEnslSsiEnvelope, Substance, SubstanceCommon, NameType, CodeType, VersionType, CvType } from '@/types/sensl-ssi';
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
 * Parse SEnsl-ssi XML file and convert to SEnslSsiEnvelope
 */
export function parseSEnslSsiXml(filePath: string): SEnslSsiEnvelope {
  const xmlContent = readFileSync(filePath, 'utf-8');
  const parsed = parser.parse(xmlContent);

  // Handle namespace - envelope is the root element
  const envelope = parsed.envelope || parsed;

  // Extract timestamp
  const timestamp = envelope['@_timestamp'] || envelope.timestamp;

  // Parse substance elements
  const substances = parseSubstances(envelope.substance || []);

  return {
    timestamp: timestamp || '',
    substance: substances,
  };
}

/**
 * Parse Substance elements from XML structure
 */
function parseSubstances(substancesXml: any): Substance[] {
  if (!substancesXml) {
    return [];
  }

  // Handle both single substance and array of substances
  const substanceArray = Array.isArray(substancesXml)
    ? substancesXml
    : [substancesXml];

  return substanceArray.map((substance: any): Substance => {
    const common = parseSubstanceCommon(substance.common || {});

    return {
      common: common,
    };
  });
}

/**
 * Parse SubstanceCommon from XML structure
 */
function parseSubstanceCommon(commonXml: any): SubstanceCommon {
  const substanceId = getTextContent(commonXml['substance-id']) || undefined;
  const substanceClassificationCv = commonXml['substance-classification-cv']
    ? parseCvType(commonXml['substance-classification-cv'])
    : undefined;

  // Parse substance names
  const substanceNames = parseSubstanceNames(commonXml['substance-names']);

  // Parse substance codes (optional)
  const substanceCodes = commonXml['substance-codes']
    ? parseSubstanceCodes(commonXml['substance-codes'])
    : undefined;

  // Parse versions
  const versions = parseVersions(commonXml.versions || {});

  // Parse reference information (optional)
  const referenceInformation = commonXml['reference-information']
    ? parseReferenceInformation(commonXml['reference-information'])
    : undefined;

  return {
    substanceId: substanceId,
    substanceClassificationCv: substanceClassificationCv,
    substanceNames: {
      substanceName: substanceNames,
    },
    substanceCodes: substanceCodes
      ? {
          substanceCode: substanceCodes,
        }
      : undefined,
    versions: {
      version: versions,
    },
    referenceInformation: referenceInformation,
  };
}

/**
 * Parse CvType from XML structure
 */
function parseCvType(cvXml: any): CvType {
  const termId = cvXml['@_term-id'] || cvXml['term-id'] || undefined;
  const termRevisionNum = cvXml['@_term-revision-num'] || cvXml['term-revision-num'] || undefined;
  const termLang = cvXml['@_term-lang'] || cvXml['term-lang'] || undefined;
  const termEnglishEquiv = cvXml['@_term-english-equiv'] || cvXml['term-english-equiv'] || undefined;
  const value = getTextContent(cvXml) || '';

  return {
    termId: termId,
    termRevisionNum: termRevisionNum,
    termLang: termLang,
    termEnglishEquiv: termEnglishEquiv,
    value: value,
  };
}

/**
 * Parse substance names
 */
function parseSubstanceNames(namesXml: any): NameType[] {
  if (!namesXml || !namesXml['substance-name']) {
    return [];
  }

  const nameArray = Array.isArray(namesXml['substance-name'])
    ? namesXml['substance-name']
    : [namesXml['substance-name']];

  return nameArray.map((name: any): NameType => {
    const substanceName = getTextContent(name['substance-name']) || '';
    const substanceNameTypeCv = name['substance-name-type-cv']
      ? parseCvType(name['substance-name-type-cv'])
      : { value: '' };
    const languageCv = getTextContent(name['language-cv']) || '';

    // Parse official names (optional)
    const officialNames = name['official-names']
      ? parseOfficialNames(name['official-names'])
      : undefined;

    return {
      substanceName: substanceName,
      substanceNameTypeCv: substanceNameTypeCv,
      languageCv: languageCv,
      officialNames: officialNames,
    };
  });
}

/**
 * Parse official names
 */
function parseOfficialNames(officialNamesXml: any): { officialName: any[] } | undefined {
  if (!officialNamesXml || !officialNamesXml['official-name']) {
    return undefined;
  }

  const officialNameArray = Array.isArray(officialNamesXml['official-name'])
    ? officialNamesXml['official-name']
    : [officialNamesXml['official-name']];

  const officialNames = officialNameArray.map((officialName: any) => ({
    officialNameTypeCv: parseCvType(officialName['official-name-type-cv']),
    officialNameStatusCv: parseCvType(officialName['official-name-status-cv']),
  }));

  return {
    officialName: officialNames,
  };
}

/**
 * Parse substance codes
 */
function parseSubstanceCodes(codesXml: any): CodeType[] {
  if (!codesXml || !codesXml['substance-code']) {
    return [];
  }

  const codeArray = Array.isArray(codesXml['substance-code'])
    ? codesXml['substance-code']
    : [codesXml['substance-code']];

  return codeArray.map((code: any): CodeType => {
    const codeValue = getTextContent(code.code) || '';
    const codeSystemCv = code['code-system-cv'] ? parseCvType(code['code-system-cv']) : { value: '' };
    const codeSystemStatusCv = code['code-system-status-cv']
      ? parseCvType(code['code-system-status-cv'])
      : { value: '' };

    return {
      code: codeValue,
      codeSystemCv: codeSystemCv,
      codeSystemStatusCv: codeSystemStatusCv,
    };
  });
}

/**
 * Parse versions
 */
function parseVersions(versionsXml: any): VersionType[] {
  if (!versionsXml || !versionsXml.version) {
    return [];
  }

  const versionArray = Array.isArray(versionsXml.version)
    ? versionsXml.version
    : [versionsXml.version];

  return versionArray.map((version: any): VersionType => {
    const effectiveDate = getTextContent(version['effective-date']) || '';

    return {
      effectiveDate: effectiveDate,
    };
  });
}

/**
 * Parse reference information
 */
function parseReferenceInformation(refXml: any): any {
  const comment = getTextContent(refXml.comment) || undefined;
  // Note: substance-classifications parsing can be added later if needed
  return {
    comment: comment,
  };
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
 * Read and parse SEnsl_ssi.xml from the data_sources directory
 */
export function readSEnslSsiFromDataSources(): SEnslSsiEnvelope {
  const filePath = join(process.cwd(), 'data_sources', 'sensl-v2.0', 'SEnsl_ssi.xml');
  return parseSEnslSsiXml(filePath);
}
