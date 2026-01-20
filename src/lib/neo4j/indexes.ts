/**
 * Neo4j index management for code systems
 */

import { getSession } from './index';

/**
 * Create all necessary indexes for code system imports
 * This should be called before importing code systems for optimal performance
 */
export async function createCodeSystemIndexes(): Promise<void> {
  const session = await getSession();
  
  try {
    console.log('Creating indexes...');
    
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
    
    // Composite index for Designation nodes (conceptCode + codeSystem + value + language)
    await session.run(
      `CREATE INDEX designation_composite IF NOT EXISTS
       FOR (d:Designation)
       ON (d.conceptCode, d.codeSystem, d.value, d.language)`
    );
    
    console.log('Indexes created successfully');
  } finally {
    await session.close();
  }
}
