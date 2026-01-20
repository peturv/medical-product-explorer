/**
 * Neo4j index management
 * All indexes should be created before any imports for optimal performance
 */

import { getSession } from './index';
import { logger } from '@/config/logger';

/**
 * Create all necessary indexes for code system and lexicon imports
 * CodeSystems and Lexicons both use CodeSystem/Concept/Designation labels
 */
export async function createCodeSystemIndexes(): Promise<void> {
  const session = await getSession();
  
  try {
    logger.log('Creating CodeSystem/Concept/Designation indexes...');
    
    // Index for CodeSystem nodes (by name)
    await session.run(
      `CREATE INDEX code_system_name IF NOT EXISTS
       FOR (cs:CodeSystem)
       ON (cs.name)`
    );
    
    // Composite index for Concept nodes (code + codeSystem)
    await session.run(
      `CREATE INDEX concept_code_system IF NOT EXISTS
       FOR (c:Concept)
       ON (c.code, c.codeSystem)`
    );
    
    // Composite index for Designation nodes (conceptCode + codeSystem + value + language + use)
    // This index supports lexicon designations which have a 'use' property
    await session.run(
      `CREATE INDEX designation_composite IF NOT EXISTS
       FOR (d:Designation)
       ON (d.conceptCode, d.codeSystem, d.value, d.language, d.use)`
    );
    
    // Index for Designation nodes without 'use' (for code system designations)
    // Code system designations are unique by value and language only (not tied to concept/codeSystem)
    await session.run(
      `CREATE INDEX designation_value_language IF NOT EXISTS
       FOR (d:Designation)
       ON (d.value, d.language)`
    );
    
    logger.log('CodeSystem indexes created successfully');
  } finally {
    await session.close();
  }
}

/**
 * Create all necessary indexes for substance imports
 */
export async function createSubstanceIndexes(): Promise<void> {
  const session = await getSession();
  
  try {
    logger.log('Creating substance indexes...');
    
    // Index for Substance nodes (by seNSLid)
    await session.run(
      `CREATE INDEX substance_id IF NOT EXISTS
       FOR (s:Substance)
       ON (s.seNSLid)`
    );
    
    // Composite index for RecommendedName nodes (from NSL)
    await session.run(
      `CREATE INDEX recommended_name_composite IF NOT EXISTS
       FOR (rn:RecommendedName)
       ON (rn.seNSLid, rn.name, rn.code, rn.codeSystem)`
    );
    
    // Composite index for SubstanceName nodes (from SSI)
    await session.run(
      `CREATE INDEX substance_name_composite IF NOT EXISTS
       FOR (sn:SubstanceName)
       ON (sn.seNSLid, sn.nameTypeTermId, sn.languageCv)`
    );
    
    logger.log('Substance indexes created successfully');
  } finally {
    await session.close();
  }
}

/**
 * Create all necessary indexes for product imports
 */
export async function createProductIndexes(): Promise<void> {
  const session = await getSession();
  try {
    logger.log('Creating product indexes...');
    
    await session.run('CREATE INDEX product_nplid IF NOT EXISTS FOR (p:Product) ON (p.nplid)');
    await session.run('CREATE INDEX package_nplpackid IF NOT EXISTS FOR (p:Package) ON (p.nplpackid)');
    await session.run('CREATE INDEX pharmaceutical_product_id IF NOT EXISTS FOR (pp:PharmaceuticalProduct) ON (pp.id)');
    await session.run('CREATE INDEX pack_condition_id IF NOT EXISTS FOR (pc:PackCondition) ON (pc.id)');
    
    logger.log('Product indexes created successfully');
  } finally {
    await session.close();
  }
}

/**
 * Create all necessary indexes for organization imports
 */
export async function createOrganizationIndexes(): Promise<void> {
  const session = await getSession();
  try {
    logger.log('Creating organization indexes...');
    
    await session.run('CREATE INDEX organization_id IF NOT EXISTS FOR (o:Organization) ON (o.id)');
    await session.run('CREATE INDEX organization_country IF NOT EXISTS FOR (o:Organization) ON (o.country)');
    
    logger.log('Organization indexes created successfully');
  } finally {
    await session.close();
  }
}

/**
 * Create all necessary indexes for interchange group imports
 */
export async function createInterchangeIndexes(): Promise<void> {
  const session = await getSession();
  try {
    logger.log('Creating interchange group indexes...');
    
    await session.run('CREATE INDEX interchange_substance_group_id IF NOT EXISTS FOR (isg:InterchangeSubstanceGroup) ON (isg.id)');
    await session.run('CREATE INDEX interchange_pharmform_group_id IF NOT EXISTS FOR (ipg:InterchangePharmformGroup) ON (ipg.id)');
    await session.run('CREATE INDEX interchange_strength_group_id IF NOT EXISTS FOR (isg:InterchangeStrengthGroup) ON (isg.id)');
    
    logger.log('Interchange group indexes created successfully');
  } finally {
    await session.close();
  }
}

/**
 * Create all indexes needed for the entire import process
 * Call this before starting any imports
 */
export async function createAllIndexes(): Promise<void> {
  logger.log('=== Creating all indexes ===\n');
  await createCodeSystemIndexes();
  logger.log('');
  await createSubstanceIndexes();
  logger.log('');
  await createProductIndexes();
  logger.log('');
  await createOrganizationIndexes();
  logger.log('');
  await createInterchangeIndexes();
  logger.log('');
  logger.log('=== All indexes created ===\n');
}
