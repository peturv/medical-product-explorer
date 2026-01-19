/**
 * Neo4j functions for merging NSL substances
 */

import { getSession } from './neo4j';
import { NSLSubstanceType, RecommendedNameType, SubstanceSubstanceRelationType } from '@/types/sensl-other';

/**
 * Merge NSL substances into Neo4j
 * Creates or updates:
 * - Substance nodes with seNSLid and properties
 * - RecommendedName nodes for each recommended name
 * - Relationships between them
 * 
 * @param substances Array of NSL substances to merge
 * @param batchSize Number of substances to process in each batch (default: 1000)
 */
export async function mergeNSLSubstances(substances: NSLSubstanceType[], batchSize: number = 1000): Promise<void> {
  const session = await getSession();
  
  try {
    // Process substances in batches
    for (let i = 0; i < substances.length; i += batchSize) {
      const batch = substances.slice(i, i + batchSize);
      await mergeNSLSubstancesBatch(session, batch);
      
      if ((i + batchSize) % 1000 === 0 || i + batchSize >= substances.length) {
        const processed = Math.min(i + batchSize, substances.length);
        console.log(`  Processed ${processed}/${substances.length} substances...`);
      }
    }
  } finally {
    await session.close();
  }
}

/**
 * Merge a batch of NSL substances into Neo4j
 */
async function mergeNSLSubstancesBatch(
  session: any,
  substances: NSLSubstanceType[]
): Promise<void> {
  // Prepare substance data
  const substanceData = substances.map(substance => ({
    seNSLid: substance.seNSLid,
    narcoticClassCode: substance.narcoticClass?.code || null,
    narcoticClassCodeSystem: substance.narcoticClass?.codeSystem || null,
    biologicalSubstance: substance.biologicalSubstancePharmaceuticalLegislation,
    recommendedNames: substance.recommendedName,
    substanceRelations: substance.substanceSubstanceRelation || [],
  }));

  // Batch merge substances
  await session.run(
    `UNWIND $substances AS substanceData
     MERGE (substance:NSLSubstance {seNSLid: substanceData.seNSLid})
     SET substance.narcoticClassCode = substanceData.narcoticClassCode,
         substance.narcoticClassCodeSystem = substanceData.narcoticClassCodeSystem,
         substance.biologicalSubstance = substanceData.biologicalSubstance,
         substance.updatedAt = datetime()`,
    {
      substances: substanceData,
    }
  );

  // Batch merge recommended names
  const recommendedNameData: Array<{
    seNSLid: string;
    name: string;
    code: string;
    codeSystem: string;
  }> = [];

  for (const substance of substances) {
    for (const recommendedName of substance.recommendedName) {
      recommendedNameData.push({
        seNSLid: substance.seNSLid,
        name: recommendedName.name,
        code: recommendedName.recommendedNameClass.code,
        codeSystem: recommendedName.recommendedNameClass.codeSystem,
      });
    }
  }

  if (recommendedNameData.length > 0) {
    await session.run(
      `UNWIND $recommendedNames AS nameData
       MATCH (substance:NSLSubstance {seNSLid: nameData.seNSLid})
       MERGE (name:RecommendedName {
         seNSLid: nameData.seNSLid,
         name: nameData.name,
         code: nameData.code,
         codeSystem: nameData.codeSystem
       })
       SET name.updatedAt = datetime()
       MERGE (substance)-[:HAS_RECOMMENDED_NAME]->(name)`,
      {
        recommendedNames: recommendedNameData,
      }
    );
  }

  // Note: Substance-substance relations will be added later as requested
}

/**
 * Create indexes for NSL substance nodes
 */
export async function createNSLSubstanceIndexes(): Promise<void> {
  const session = await getSession();
  
  try {
    console.log('Creating NSL substance indexes...');
    
    // Index for NSLSubstance nodes (by seNSLid)
    await session.run(
      `CREATE INDEX nsl_substance_id IF NOT EXISTS
       FOR (s:NSLSubstance)
       ON (s.seNSLid)`
    );
    
    // Composite index for RecommendedName nodes
    await session.run(
      `CREATE INDEX recommended_name_composite IF NOT EXISTS
       FOR (rn:RecommendedName)
       ON (rn.seNSLid, rn.name, rn.code, rn.codeSystem)`
    );
    
    console.log('NSL substance indexes created successfully');
  } finally {
    await session.close();
  }
}

/**
 * Delete all NSL substance data imported from SEnsl_other.xml
 * This includes NSLSubstance nodes, RecommendedName nodes, and their relationships
 */
export async function deleteNSLSubstances(): Promise<void> {
  const session = await getSession();
  
  try {
    console.log('Deleting NSL substance data...');
    
    // Delete RecommendedName nodes and their relationships
    const recommendedNameResult = await session.run(
      `MATCH (rn:RecommendedName)
       DETACH DELETE rn
       RETURN count(rn) as deletedNames`
    );
    
    const deletedNames = recommendedNameResult.records[0]?.get('deletedNames') || 0;
    console.log(`  Deleted ${deletedNames} RecommendedName nodes`);
    
    // Delete NSLSubstance nodes and their relationships
    const substanceResult = await session.run(
      `MATCH (s:NSLSubstance)
       DETACH DELETE s
       RETURN count(s) as deletedSubstances`
    );
    
    const deletedSubstances = substanceResult.records[0]?.get('deletedSubstances') || 0;
    console.log(`  Deleted ${deletedSubstances} NSLSubstance nodes`);
    
    console.log('Successfully deleted all NSL substance data');
  } finally {
    await session.close();
  }
}
