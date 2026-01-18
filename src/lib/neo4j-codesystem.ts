/**
 * Neo4j functions for merging code systems
 */

import { getSession } from './neo4j';
import { createCodeSystemIndexes } from './neo4j-indexes';
import { CodeSystemType, ConceptType, DesignationType } from '@/types/sensl-codesystem';

/**
 * Merge a code system into Neo4j
 * Creates or updates:
 * - Root CodeSystem node with name (from name attribute) and reference
 * - Concept nodes for each concept
 * - Designation nodes for each designation
 * - Relationships between them
 * 
 * @param codeSystem The code system to merge
 * @param batchSize Number of concepts to process in each batch (default: 1000)
 */
export async function mergeCodeSystem(codeSystem: CodeSystemType, batchSize: number = 1000, ensureIndexes: boolean = true): Promise<void> {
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
      
      if ((i + batchSize) % 1000 === 0 || i + batchSize >= concepts.length) {
        console.log(`  Processed ${Math.min(i + batchSize, concepts.length)}/${concepts.length} concepts... (${batchDuration}ms / ${totalDuration}ms)`);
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
