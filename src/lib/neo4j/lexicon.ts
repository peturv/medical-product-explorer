/**
 * Neo4j functions for merging NPL lexicons
 */

import { getSession } from './index';
import { CommonLexicon, CommonTerm, MpaId } from '@/types/xsd';
import { logger } from '@/config/logger';
import { getBatchSize } from '@/config/batch-config';

/**
 * Create indexes for lexicon-related nodes
 */
export async function createLexiconIndexes(): Promise<void> {
  const session = await getSession();
  try {
    logger.log('Creating indexes for lexicons...');
    
    await session.run('CREATE INDEX lexicon_name IF NOT EXISTS FOR (l:Lexicon) ON (l.name)');
    await session.run('CREATE INDEX term_id IF NOT EXISTS FOR (t:Term) ON (t.id)');
    await session.run('CREATE INDEX term_id_lexicon IF NOT EXISTS FOR (t:Term) ON (t.id, t.lexiconName)');
    
    logger.log('Lexicon indexes created successfully');
  } finally {
    await session.close();
  }
}

/**
 * Merge NPL lexicons into Neo4j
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

  // Create or update Lexicon node
  await session.run(
    `MERGE (lexicon:Lexicon {name: $lexiconName})
     SET lexicon.description = $lexiconDescription,
         lexicon.updatedAt = datetime()`,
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

    let enTerm = '';
    let svTerm = '';
    let enShort = '';
    let svShort = '';

    for (const tn of termNames) {
      if (!tn) continue;
      
      // Check both xml:lang and lang (parser might remove namespace prefix)
      const lang = tn['@_xml:lang'] || '';
      const value = tn['@_v'] || '';
      
      if (lang === 'en') {
        enTerm = value;
      } else if (lang === 'sv') {
        svTerm = value;
      }
    }

    for (const sn of shortNames) {
      if (!sn) continue;
      
      // Check both xml:lang and lang (parser might remove namespace prefix)
      const lang = sn['@_xml:lang'] || '';
      const value = sn['@_v'] || '';
      
      if (lang === 'en') {
        enShort = value;
      } else if (lang === 'sv') {
        svShort = value;
      }
    }

    // Extract status code
    const status = term.status?.['@_status-code'] || null;

    // Build term properties
    const termProps: any = {
      lexiconName,
      id: mpaIdText,
      enTerm,
      svTerm,
      enShort,
      svShort,
      status,
    };

    // Add mpaId attributes as properties
    if (mpaIdAttrs['@_edqm-Id']) {
      termProps.edqmId = mpaIdAttrs['@_edqm-Id'];
    }
    if (mpaIdAttrs['@_ehm-Id']) {
      termProps.ehmId = mpaIdAttrs['@_ehm-Id'];
    }
    if (mpaIdAttrs['@_ema-Id']) {
      termProps.emaId = mpaIdAttrs['@_ema-Id'];
    }

    return termProps;
  });

  // Create terms and relationships
  await session.run(
    `UNWIND $terms AS termData
     MATCH (lexicon:Lexicon {name: termData.lexiconName})
     MERGE (term:Term {id: termData.id, lexiconName: termData.lexiconName})
     SET term.en_term = termData.enTerm,
         term.sv_term = termData.svTerm,
         term.en_short = termData.enShort,
         term.sv_short = termData.svShort,
         term.status = termData.status,
         term.edqmId = termData.edqmId,
         term.ehmId = termData.ehmId,
         term.emaId = termData.emaId,
         term.updatedAt = datetime()
     MERGE (lexicon)-[:CONTAINS]->(term)`,
    { terms: termData }
  );
}

/**
 * Delete all lexicon-related nodes and relationships
 */
export async function deleteAllLexicons(): Promise<void> {
  const session = await getSession();
  try {
    logger.log('Deleting all lexicons...');
    
    await session.run('MATCH (l:Lexicon) DETACH DELETE l');
    await session.run('MATCH (t:Term) DETACH DELETE t');
    
    logger.log('All lexicons deleted successfully');
  } finally {
    await session.close();
  }
}
