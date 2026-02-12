/**
 * Neo4j functions for merging NPL lexicons
 */

import { getSession } from '@/lib/neo4j/neo4j';
import { CommonLexicon, CommonTerm, MpaId } from '@/types/xsd';
import { getBatchSize, logger } from '@/config';

/**
 * Merge NPL lexicons into Neo4j
 * Note: Indexes should be created before calling this function using createCodeSystemIndexes()
 * 
 * @param lexicons Array of lexicons to merge
 */
export async function mergeLexicons(lexicons: CommonLexicon[]): Promise<void> {
  const session = await getSession();
  
  try {
    for (const lexicon of lexicons) {
      await mergeLexicon(session, lexicon);
    }
  } finally {
    await session.close();
  }
}

/**
 * Merge a single lexicon into Neo4j
 */
async function mergeLexicon(session: any, lexicon: CommonLexicon): Promise<void> {
  const header = lexicon.commonHeader;
  const lexiconName = header['lexicon-name'];
  const lexiconDescription = header['lexicon-description'];

  // Create or update CodeSystem node (lexicons are CodeSystems)
  await session.run(
    `MERGE (cs:CodeSystem {name: $lexiconName})
     SET cs.description = $lexiconDescription,
         cs.updatedAt = datetime()`,
    {
      lexiconName,
      lexiconDescription,
    }
  );

  // Process terms
  const terms = Array.isArray(lexicon.commonTerm) ? lexicon.commonTerm : [lexicon.commonTerm];
  const batchSize = getBatchSize();

  for (let i = 0; i < terms.length; i += batchSize) {
    const batch = terms.slice(i, i + batchSize);
    await mergeTermsBatch(session, lexiconName, batch);
    
    const processed = Math.min(i + batchSize, terms.length);
    logger.log(`  Processed ${processed}/${terms.length} terms for ${lexiconName}...`);
  }
}

/**
 * Merge a batch of terms into Neo4j
 */
async function mergeTermsBatch(session: any, lexiconName: string, terms: CommonTerm[]): Promise<void> {
  const termData = terms.map(term => {
    // Extract mpaId text content and attributes
    // mpaId can be a string, number (when parser converts "001" to 1), or an object with #text and attributes
    // The mpaId text content is the unique identifier for the term
    let mpaIdText = '';
    const mpaIdAttrs: any = {};

    if (typeof term.mpaId === 'string') {
      mpaIdText = String(term.mpaId).trim();
    } else if (typeof term.mpaId === 'number') {
      // Parser may convert "001" to number 1, preserve leading zeros by reading from XML
      // For now, convert to string - we'll need to preserve original format
      mpaIdText = String(term.mpaId);
    } else if (term.mpaId && typeof term.mpaId === 'object') {
      // Object can have #text property or the value might be stored directly
      if (term.mpaId['#text'] !== undefined) {
        mpaIdText = String(term.mpaId['#text']).trim();
      } else {
        // If no #text, try to get the value directly (might be stored as a property)
        const keys = Object.keys(term.mpaId).filter(k => !k.startsWith('@_')) as (keyof MpaId)[];
        if (keys.length > 0) {
          mpaIdText = String(term.mpaId[keys[0] as keyof MpaId]).trim();
        }
      }
      
      // Extract attributes
      if (term.mpaId['@_edqm-Id']) {
        mpaIdAttrs['@_edqm-Id'] = term.mpaId['@_edqm-Id'];
      }
      if (term.mpaId['@_ehm-Id']) {
        mpaIdAttrs['@_ehm-Id'] = term.mpaId['@_ehm-Id'];
      }
      if (term.mpaId['@_ema-Id']) {
        mpaIdAttrs['@_ema-Id'] = term.mpaId['@_ema-Id'];
      }
    } else if (term.mpaId !== null && term.mpaId !== undefined) {
      // Fallback: convert to string
      mpaIdText = String(term.mpaId).trim();
    }
    
    // Ensure mpaId is not empty - it's required as the unique identifier
    if (!mpaIdText) {
      throw new Error(`Term in lexicon ${lexiconName} has empty mpaId`);
    }

    // Extract term-name and short-name by language
    // The value is in the "v" attribute, language is in "xml:lang" or "lang" attribute
    const termNames = Array.isArray(term['term-name']) ? term['term-name'] : [term['term-name']];
    const shortNames = Array.isArray(term['short-name']) ? term['short-name'] : [term['short-name']];

    // Collect designations with proper use codes
    // term-name -> use = http://snomed.info/sct#900000000000003001 (Fully specified name)
    // short-name -> use = https://heybaberiba.com/designation-use#short-name
    const designations: Array<{
      value: string;
      language: string;
      use: string;
    }> = [];

    for (const tn of termNames) {
      if (!tn) continue;
      
      const lang = tn['@_lang'] || '';
      const value = tn['@_v'] || '';
      
      if (value && lang) {
        designations.push({
          value,
          language: lang,
          use: 'http://snomed.info/sct#900000000000003001', // Fully specified name
        });
      }
    }

    for (const sn of shortNames) {
      if (!sn) continue;
      
      const lang = sn['@_lang'] || '';
      const value = sn['@_v'] || '';
      
      if (value && lang) {
        designations.push({
          value,
          language: lang,
          use: 'https://heybaberiba.com/designation-use#short-name',
        });
      }
    }

    // Extract status code
    const status = term.status?.['@_status-code'] || null;

    // Swedish term-name (for substance-description-lx -> SubstanceDescription)
    const svTermName = termNames.find((t) => t && t['@_lang'] === 'sv');
    const nameSv = svTermName && svTermName['@_v'] ? svTermName['@_v'] : '';

    // Build concept data (terms are concepts in CodeSystem)
    return {
      codeSystemName: lexiconName,
      code: mpaIdText, // mpaId is the concept code
      designations,
      status,
      nameSv,
      // Store mpaId attributes for later use (might be alternative codes)
      edqmId: mpaIdAttrs["@_edqm-Id"] || null,
      ehmId: mpaIdAttrs["@_ehm-Id"] || null,
      emaId: mpaIdAttrs["@_ema-Id"] || null,
    };
  });

  // Create concepts and designations
  // First, create all concepts with their properties and relationships
  await session.run(
    `UNWIND $concepts AS conceptData
     MATCH (cs:CodeSystem {name: conceptData.codeSystemName})
     MERGE (concept:Concept {code: conceptData.code, codeSystem: conceptData.codeSystemName})
     SET concept.status = conceptData.status,
         concept.edqmId = conceptData.edqmId,
         concept.ehmId = conceptData.ehmId,
         concept.emaId = conceptData.emaId
     MERGE (cs)-[:HAS_CONCEPT]->(concept)`,
    { concepts: termData }
  );

  // Then create designations with use codes
  const designationData: Array<{
    codeSystemName: string;
    conceptCode: string;
    value: string;
    language: string;
    use: string;
  }> = [];

  for (const concept of termData) {
    for (const designation of concept.designations) {
      designationData.push({
        codeSystemName: concept.codeSystemName,
        conceptCode: concept.code,
        value: designation.value,
        language: designation.language,
        use: designation.use,
      });
    }
  }

  if (designationData.length > 0) {
    await session.run(
      `UNWIND $designations AS designationData
       MATCH (concept:Concept {code: designationData.conceptCode, codeSystem: designationData.codeSystemName})
       MERGE (designation:Designation {
         value: designationData.value,
         language: designationData.language,
         use: designationData.use
       })
       SET designation.updatedAt = datetime()
       MERGE (concept)-[:HAS_DESIGNATION]->(designation)`,
      { designations: designationData }
    );
  }

  // For substance-description-lx, create SubstanceDescription nodes (mpaId + Swedish name)
  if (lexiconName === "substance-description-lx") {
    const substanceDescriptions = termData
      .filter((t) => t.code)
      .map((t) => ({ mpaId: t.code, name: t.nameSv || "" }));
    if (substanceDescriptions.length > 0) {
      await session.run(
        `UNWIND $items AS item
         MERGE (sd:SubstanceDescription {mpaId: item.mpaId})
         SET sd.name = item.name,
             sd.updatedAt = datetime()`,
        { items: substanceDescriptions }
      );
    }
  }
}

/**
 * Delete all lexicon-related nodes and relationships
 * Note: This deletes CodeSystem nodes created from lexicons, but not from codesystem imports
 * We identify lexicon-based CodeSystems by checking if they have Concept nodes with designations that have use codes
 */
export async function deleteAllLexicons(): Promise<void> {
  const session = await getSession();
  try {
    logger.log('Deleting all lexicons (CodeSystem/Concept/Designation/SubstanceDescription)...');

    // Delete SubstanceDescription nodes (created from substance-description-lx)
    await session.run("MATCH (sd:SubstanceDescription) DETACH DELETE sd");
    
    // Delete lexicon-based CodeSystems and their concepts/designations
    // We can identify them by the use codes in designations
    await session.run(`
      MATCH (cs:CodeSystem)-[:HAS_CONCEPT]->(concept:Concept)-[:HAS_DESIGNATION]->(d:Designation)
      WHERE d.use IS NOT NULL
      DETACH DELETE cs, concept, d
    `);
    
    // Also clean up any orphaned concepts/designations
    await session.run('MATCH (c:Concept) WHERE NOT (c)<-[:HAS_CONCEPT]-() DETACH DELETE c');
    await session.run('MATCH (d:Designation) WHERE NOT (d)<-[:HAS_DESIGNATION]-() DETACH DELETE d');
    
    logger.log('All lexicons deleted successfully');
  } finally {
    await session.close();
  }
}
