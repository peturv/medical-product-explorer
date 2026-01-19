/**
 * Neo4j functions for merging NSL substances
 */

import { getSession } from './neo4j';
import { NSLSubstanceType, RecommendedNameType, SubstanceSubstanceRelationType } from '@/types/sensl-other';

/**
 * Merge NSL substances into Neo4j
 * Creates or updates:
 * - Substance nodes with seNSLid and NSL-specific properties
 * - RecommendedName nodes for each recommended name
 * - Relationships between them
 * 
 * @param substances Array of NSL substances to merge
 * @param batchSize Number of substances to process in each batch (default: 1000)
 */
export async function mergeNSLSubstances(substances: NSLSubstanceType[], batchSize: number = 1000): Promise<void> {
  const session = await getSession();
  
  try {
    // Collect all relationship data across all batches
    const allRelationData: Array<{
      fromSeNSLid: string;
      toSeNSLid: string;
      relationCode: string;
    }> = [];

    // First pass: Create all Substance nodes and collect relationship data
    for (let i = 0; i < substances.length; i += batchSize) {
      const batch = substances.slice(i, i + batchSize);
      const batchRelationData = await mergeNSLSubstancesBatch(session, batch);
      allRelationData.push(...batchRelationData);
      
      if ((i + batchSize) % 1000 === 0 || i + batchSize >= substances.length) {
        const processed = Math.min(i + batchSize, substances.length);
        console.log(`  Processed ${processed}/${substances.length} substances...`);
      }
    }

    // Second pass: Create all substance-substance relationships (now all nodes exist)
    if (allRelationData.length > 0) {
      const hasProblemRel = allRelationData.some(r => 
        r.fromSeNSLid === 'ID1IRRMCW19ULUHKMS' && 
        r.toSeNSLid === 'IDE4POC5U9A8PVERT1' && 
        r.relationCode === 'PARENT'
      );
      if (hasProblemRel) {
        console.log('  DEBUG: Found PARENT relationship in allRelationData');
      }

      const result = await session.run(
        `UNWIND $relations AS relationData
         MATCH (from:Substance {seNSLid: relationData.fromSeNSLid})
         MATCH (to:Substance {seNSLid: relationData.toSeNSLid})
         CALL apoc.merge.relationship(from, 'HAS_' + relationData.relationCode, {}, {}, to) YIELD rel
         RETURN count(rel) as created`,
        {
          relations: allRelationData,
        }
      );
      
      const created = result.records[0]?.get('created')?.toNumber() || 0;
      console.log(`  Created ${created} substance-substance relationships from ${allRelationData.length} definitions`);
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
): Promise<Array<{fromSeNSLid: string; toSeNSLid: string; relationCode: string}>> {
  // Prepare substance data
  const substanceData = substances.map(substance => ({
    seNSLid: substance.seNSLid,
    narcoticClassCode: substance.narcoticClass?.code || null,
    narcoticClassCodeSystem: substance.narcoticClass?.codeSystem || null,
    biologicalSubstance: substance.biologicalSubstancePharmaceuticalLegislation,
    recommendedNames: substance.recommendedName,
    substanceRelations: substance.substanceSubstanceRelation || [],
  }));

  // Batch merge substances - use Substance node (not NSLSubstance)
  await session.run(
    `UNWIND $substances AS substanceData
     MERGE (substance:Substance {seNSLid: substanceData.seNSLid})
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
       MATCH (substance:Substance {seNSLid: nameData.seNSLid})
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

  // Collect substance-substance relation data (will be processed after all nodes are created)
  const relationData: Array<{
    fromSeNSLid: string;
    toSeNSLid: string;
    relationCode: string;
  }> = [];

  for (const substance of substances) {
    if (substance.substanceSubstanceRelation) {
      for (const relation of substance.substanceSubstanceRelation) {
        relationData.push({
          fromSeNSLid: substance.seNSLid,
          toSeNSLid: relation.relatedSeNSLid,
          relationCode: relation.substSubstRelation.code,
        });
      }
    }
  }

  return relationData;
}

/**
 * Create indexes for substance nodes (shared between NSL and SSI)
 * This function creates all indexes needed for both NSL and SSI substance imports
 */
export async function createSubstanceIndexes(): Promise<void> {
  const session = await getSession();
  
  try {
    console.log('Creating substance indexes...');
    
    // Index for Substance nodes (by seNSLid)
    // Used in: MERGE (substance:Substance {seNSLid: ...}) and MATCH (substance:Substance {seNSLid: ...})
    await session.run(
      `CREATE INDEX substance_id IF NOT EXISTS
       FOR (s:Substance)
       ON (s.seNSLid)`
    );
    
    // Composite index for RecommendedName nodes (from NSL)
    // Used in: MERGE (name:RecommendedName {seNSLid: ..., name: ..., code: ..., codeSystem: ...})
    await session.run(
      `CREATE INDEX recommended_name_composite IF NOT EXISTS
       FOR (rn:RecommendedName)
       ON (rn.seNSLid, rn.name, rn.code, rn.codeSystem)`
    );
    
    // Composite index for SubstanceName nodes (from SSI)
    // Used in: MERGE (name:SubstanceName {seNSLid: ..., nameTypeTermId: ..., languageCv: ...})
    // Used in: MATCH (name:SubstanceName {seNSLid: ..., nameTypeTermId: ..., languageCv: ...})
    await session.run(
      `CREATE INDEX substance_name_composite IF NOT EXISTS
       FOR (sn:SubstanceName)
       ON (sn.seNSLid, sn.nameTypeTermId, sn.languageCv)`
    );
    
    console.log('Substance indexes created successfully');
  } finally {
    await session.close();
  }
}

/**
 * Delete all substance data (from both NSL and SSI sources)
 * This includes:
 * - Substance nodes (unified from both sources)
 * - RecommendedName nodes (from NSL)
 * - SubstanceName nodes (from SSI)
 * - SubstanceCode nodes (from SSI)
 * - Legacy SubstanceVersion nodes (if any)
 */
export async function deleteAllSubstances(): Promise<void> {
  const session = await getSession();
  
  try {
    console.log('Deleting all substance data...');
    
    // Cleanup legacy SubstanceVersion nodes (no longer created, but may exist from earlier imports)
    const versionResult = await session.run(
      `MATCH (sv:SubstanceVersion)
       DETACH DELETE sv
       RETURN count(sv) as deletedVersions`
    );
    const deletedVersions = versionResult.records[0]?.get('deletedVersions') || 0;
    if (deletedVersions > 0) {
      console.log(`  Deleted ${deletedVersions} legacy SubstanceVersion nodes`);
    }
    
    // Note: SubstanceCode nodes are no longer created - codes are stored as a list property on Substance
    // Cleanup any legacy SubstanceCode nodes that may exist from earlier imports
    const codeResult = await session.run(
      `MATCH (sc:SubstanceCode)
       DETACH DELETE sc
       RETURN count(sc) as deletedCodes`
    );
    const deletedCodes = codeResult.records[0]?.get('deletedCodes') || 0;
    if (deletedCodes > 0) {
      console.log(`  Deleted ${deletedCodes} legacy SubstanceCode nodes`);
    }
    
    // Delete SubstanceName nodes and their relationships (from SSI)
    const nameResult = await session.run(
      `MATCH (sn:SubstanceName)
       DETACH DELETE sn
       RETURN count(sn) as deletedNames`
    );
    const deletedNames = nameResult.records[0]?.get('deletedNames') || 0;
    console.log(`  Deleted ${deletedNames} SubstanceName nodes`);
    
    // Delete RecommendedName nodes and their relationships (from NSL)
    const recommendedNameResult = await session.run(
      `MATCH (rn:RecommendedName)
       DETACH DELETE rn
       RETURN count(rn) as deletedRecommendedNames`
    );
    const deletedRecommendedNames = recommendedNameResult.records[0]?.get('deletedRecommendedNames') || 0;
    console.log(`  Deleted ${deletedRecommendedNames} RecommendedName nodes`);
    
    // Delete Substance nodes and their relationships (unified from both sources)
    const substanceResult = await session.run(
      `MATCH (s:Substance)
       DETACH DELETE s
       RETURN count(s) as deletedSubstances`
    );
    const deletedSubstances = substanceResult.records[0]?.get('deletedSubstances') || 0;
    console.log(`  Deleted ${deletedSubstances} Substance nodes`);
    
    console.log('Successfully deleted all substance data');
  } finally {
    await session.close();
  }
}
