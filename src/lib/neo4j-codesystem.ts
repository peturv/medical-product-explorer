/**
 * Neo4j functions for merging code systems
 */

import { getSession } from './neo4j';
import { createCodeSystemIndexes } from './neo4j-indexes';
import { CodeSystemType, ConceptType, DesignationType } from '@/types/sensl-codesystem';
import { getBatchSize } from './batch-config';
import { logger } from './logger';

/**
 * Merge a code system into Neo4j
 * Creates or updates:
 * - Root CodeSystem node with name (from name attribute) and reference
 * - Concept nodes for each concept
 * - Designation nodes for each designation
 * - Relationships between them
 * 
 * @param codeSystem The code system to merge
 * @param ensureIndexes Whether to ensure indexes exist before importing (default: true)
 */
export async function mergeCodeSystem(codeSystem: CodeSystemType, ensureIndexes: boolean = true): Promise<void> {
  const batchSize = getBatchSize();
  const session = await getSession();
  
  try {
    // Ensure indexes exist before importing (only on first call)
    if (ensureIndexes) {
      await createCodeSystemIndexes();
    }
    
    // Merge the root code system node using the name attribute as the identifier
    await session.run(
      `MERGE (cs:CodeSystem {name: $name})
       SET cs.reference = $reference,
           cs.updatedAt = datetime()
       RETURN cs`,
      {
        name: codeSystem.name,
        reference: codeSystem.reference || null,
      }
    );

    // Process concepts in batches
    const mergeStartTime = Date.now();
    const concepts = codeSystem.concepts.concept;
    for (let i = 0; i < concepts.length; i += batchSize) {
      const batchStartTime = Date.now();
      const batch = concepts.slice(i, i + batchSize);
      await mergeConceptsBatch(session, codeSystem.name, batch);
      const batchDuration = Date.now() - batchStartTime;
      const totalDuration = Date.now() - mergeStartTime;
      
      if ((i + batchSize) % batchSize === 0 || i + batchSize >= concepts.length) {
        logger.log(`  Processed ${Math.min(i + batchSize, concepts.length)}/${concepts.length} concepts... (${batchDuration}ms / ${totalDuration}ms)`);
      }
    }
  } finally {
    await session.close();
  }
}

/**
 * Merge a batch of concepts into Neo4j
 */
async function mergeConceptsBatch(
  session: any,
  codeSystemName: string,
  concepts: ConceptType[]
): Promise<void> {
  // Prepare concept data
  const conceptData = concepts.map(concept => ({
    code: String(concept.code),
    fromDate: concept.fromDate || null,
    throughDate: concept.throughDate || null,
    designations: concept.designations.designation,
  }));

  // Batch merge concepts
  // For ATC codes, only root-level concepts connect to CodeSystem
  // For other code systems, all concepts connect to CodeSystem
  if (codeSystemName === 'lv-atccode') {
    // Separate root-level and child concepts for ATC
    const rootConcepts = conceptData.filter(c => getATCParentCode(c.code) === null);
    const childConcepts = conceptData.filter(c => getATCParentCode(c.code) !== null);

    // Merge all concepts first
    await session.run(
      `UNWIND $concepts AS conceptData
       MERGE (concept:Concept {code: conceptData.code, codeSystem: $codeSystemName})
       SET concept.fromDate = conceptData.fromDate,
           concept.throughDate = conceptData.throughDate,
           concept.updatedAt = datetime()`,
      {
        codeSystemName,
        concepts: conceptData,
      }
    );

    // Only connect root-level concepts to CodeSystem
    if (rootConcepts.length > 0) {
      await session.run(
        `MATCH (cs:CodeSystem {name: $codeSystemName})
         UNWIND $rootConcepts AS conceptData
         MATCH (concept:Concept {code: conceptData.code, codeSystem: $codeSystemName})
         MERGE (cs)-[:HAS_CONCEPT]->(concept)`,
        {
          codeSystemName,
          rootConcepts,
        }
      );
    }
  } else {
    // For non-ATC codes, all concepts connect to CodeSystem
    await session.run(
      `MATCH (cs:CodeSystem {name: $codeSystemName})
       UNWIND $concepts AS conceptData
       MERGE (concept:Concept {code: conceptData.code, codeSystem: $codeSystemName})
       SET concept.fromDate = conceptData.fromDate,
           concept.throughDate = conceptData.throughDate,
           concept.updatedAt = datetime()
       MERGE (cs)-[:HAS_CONCEPT]->(concept)
       RETURN concept.code as code`,
      {
        codeSystemName,
        concepts: conceptData,
      }
    );
  }

  // Special handling for ATC code hierarchy
  if (codeSystemName === 'lv-atccode') {
    await createATCHierarchyBatch(session, codeSystemName, conceptData);
  }

  // Batch merge designations for all concepts
  const designationData: Array<{
    conceptCode: string;
    language: string;
    value: string;
  }> = [];

  for (const concept of concepts) {
    for (const designation of concept.designations.designation) {
      designationData.push({
        conceptCode: String(concept.code),
        language: designation.language,
        value: designation.value,
      });
    }
  }

  if (designationData.length > 0) {
    await session.run(
      `UNWIND $designations AS designationData
       MATCH (concept:Concept {code: designationData.conceptCode, codeSystem: $codeSystemName})
       MERGE (designation:Designation {
         conceptCode: designationData.conceptCode,
         codeSystem: $codeSystemName,
         value: designationData.value,
         language: designationData.language
       })
       SET designation.updatedAt = datetime()
       MERGE (concept)-[:HAS_DESIGNATION]->(designation)`,
      {
        codeSystemName,
        designations: designationData,
      }
    );
  }
}

/**
 * Create hierarchical relationships for ATC codes based on code concatenation
 */
async function createATCHierarchyBatch(
  session: any,
  codeSystemName: string,
  conceptData: Array<{ code: string }>
): Promise<void> {
  // Prepare hierarchy data: code -> parentCode (or null for root)
  const hierarchyData = conceptData
    .map(concept => {
      const parentCode = getATCParentCode(concept.code);
      return {
        code: concept.code,
        parentCode: parentCode,
      };
    })
    .filter(item => item.parentCode !== null); // Only process items with parents

  if (hierarchyData.length > 0) {
    // Batch create parent-child relationships
    await session.run(
      `UNWIND $hierarchy AS item
       MATCH (parent:Concept {code: item.parentCode, codeSystem: $codeSystemName})
       MATCH (child:Concept {code: item.code, codeSystem: $codeSystemName})
       MERGE (parent)-[:HAS_CHILD]->(child)`,
      {
        codeSystemName,
        hierarchy: hierarchyData,
      }
    );
  }
}

/**
 * Get the parent ATC code by removing the last segment
 * Returns null if this is a root level code (single character/digit)
 */
function getATCParentCode(code: string): string | null {
  if (!code || code.length <= 1) {
    return null; // Root level
  }

  // ATC codes are hierarchical by concatenation
  // We need to find where the last segment starts
  // Patterns: A, A01, A01A, A01AA, A01AB, etc.
  
  // Try to find the last segment:
  // - Last 1-3 digits: \d{1,3}$
  // - Last 1-2 letters: [A-Z]{1,2}$
  // - Last letter: [A-Z]$
  
  // Remove last segment to get parent
  // Try digits first (1-3 digits at end)
  const digitMatch = code.match(/^(.+?)(\d{1,3})$/);
  if (digitMatch) {
    const parent = digitMatch[1];
    return parent.length > 0 ? parent : null;
  }
  
  // Try letters (1-2 letters at end)
  const letterMatch = code.match(/^(.+?)([A-Z]{1,2})$/);
  if (letterMatch) {
    const parent = letterMatch[1];
    return parent.length > 0 ? parent : null;
  }
  
  // If no match, it's likely a root level code
  return null;
}

/**
 * Merge a designation into Neo4j
 */
async function mergeDesignation(
  session: any,
  codeSystemName: string,
  conceptCode: string,
  designation: DesignationType
): Promise<void> {
  await session.run(
    `MATCH (concept:Concept {code: $conceptCode, codeSystem: $codeSystemName})
     MERGE (designation:Designation {
       conceptCode: $conceptCode,
       codeSystem: $codeSystemName,
       value: $value,
       language: $language
     })
     SET designation.updatedAt = datetime()
     MERGE (concept)-[:HAS_DESIGNATION]->(designation)
     RETURN designation`,
    {
      codeSystemName,
      conceptCode: String(conceptCode), // Explicitly convert to string
      language: designation.language,
      value: designation.value,
    }
  );
}

/**
 * Get all code systems from Neo4j
 */
export async function getCodeSystems(): Promise<any[]> {
  const session = await getSession();
  try {
    const result = await session.run(
      `MATCH (cs:CodeSystem)
       RETURN cs.name as name, cs.reference as reference
       ORDER BY cs.name`
    );
    return result.records.map(record => ({
      name: record.get('name'),
      reference: record.get('reference'),
    }));
  } finally {
    await session.close();
  }
}

/**
 * Get concepts for a specific code system
 */
export async function getConceptsForCodeSystem(codeSystemName: string): Promise<any[]> {
  const session = await getSession();
  try {
    const result = await session.run(
      `MATCH (cs:CodeSystem {name: $name})-[:HAS_CONCEPT]->(concept:Concept)
       OPTIONAL MATCH (concept)-[:HAS_DESIGNATION]->(designation:Designation)
       RETURN concept.code as code,
              concept.fromDate as fromDate,
              concept.throughDate as throughDate,
              collect(DISTINCT {
                language: designation.language,
                value: designation.value
              }) as designations
       ORDER BY concept.code`,
      { name: codeSystemName }
    );
    return result.records.map(record => ({
      code: record.get('code'),
      fromDate: record.get('fromDate'),
      throughDate: record.get('throughDate'),
      designations: record.get('designations').filter((d: any) => d.language !== null),
    }));
  } finally {
    await session.close();
  }
}

/**
 * Delete all code system data
 * This includes:
 * - CodeSystem nodes
 * - Concept nodes
 * - Designation nodes
 * - All relationships between them
 */
export async function deleteAllCodeSystems(): Promise<void> {
  const session = await getSession();
  try {
    logger.log('Deleting all code systems...');
    
    // Delete Designation nodes and their relationships
    await session.run('MATCH (d:Designation) DETACH DELETE d');
    
    // Delete Concept nodes and their relationships
    await session.run('MATCH (c:Concept) DETACH DELETE c');
    
    // Delete CodeSystem nodes and their relationships
    await session.run('MATCH (cs:CodeSystem) DETACH DELETE cs');
    
    logger.log('All code systems deleted successfully');
  } finally {
    await session.close();
  }
}
