/**
 * Neo4j functions for merging NSL substances
 */

import { getSession } from '@/lib/neo4j/neo4j';
import { NSLSubstanceType, RecommendedNameType } from '@/types/xsd';
import { getBatchSize, logger } from '@/config';

/**
 * Merge NSL substances into Neo4j
 * Creates or updates:
 * - Substance nodes with seNSLid and NSL-specific properties
 * - RecommendedName nodes for each recommended name
 * - Relationships between them
 * 
 * @param substances Array of NSL substances to merge
 */
export async function mergeNSLSubstances(substances: NSLSubstanceType[]): Promise<void> {
  const batchSize = getBatchSize();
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
      
      if ((i + batchSize) % batchSize === 0 || i + batchSize >= substances.length) {
        const processed = Math.min(i + batchSize, substances.length);
        logger.log(`  Processed ${processed}/${substances.length} substances...`);
      }
    }

    // Second pass: Create all substance-substance relationships (now all nodes exist)
    if (allRelationData.length > 0) {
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
      logger.log(`  Created ${created} substance-substance relationships from ${allRelationData.length} definitions`);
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
  // Prepare substance data with Swedish name from RecommendedName
  const substanceData = substances.map(substance => {
    // Find Swedish RecommendedName (code "rec" indicates Swedish recommended name)
    const swedishRecommendedName = substance.recommendedName.find(
      rn => rn.recommendedNameClass.code === 'rec'
    );
    const swedishName = swedishRecommendedName?.name || null;
    
    return {
      seNSLid: substance.seNSLid,
      narcoticClassCode: substance.narcoticClass?.code || null,
      narcoticClassCodeSystem: substance.narcoticClass?.codeSystem || null,
      biologicalSubstance: substance.biologicalSubstancePharmaceuticalLegislation,
      name: swedishName,
      recommendedNames: substance.recommendedName,
      substanceRelations: substance.substanceSubstanceRelation || [],
    };
  });

  // Batch merge substances - use Substance node (not NSLSubstance)
  await session.run(
    `UNWIND $substances AS substanceData
     MERGE (substance:Substance {seNSLid: substanceData.seNSLid})
     SET substance.narcoticClassCode = substanceData.narcoticClassCode,
         substance.narcoticClassCodeSystem = substanceData.narcoticClassCodeSystem,
         substance.biologicalSubstance = substanceData.biologicalSubstance,
         substance.name = COALESCE(substanceData.name, substance.name),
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
 * Delete all substance data (from both NSL and SSI sources)
 * This includes:
 * - Substance nodes (unified from both sources)
 * - RecommendedName nodes (from NSL)
 * - SubstanceName nodes (from SSI)
 */
export async function deleteAllSubstances(): Promise<void> {
  const session = await getSession();
  
  try {
    logger.log('Deleting all substance data...');
    
    // Delete SubstanceName nodes and their relationships (from SSI)
    const nameResult = await session.run(
      `MATCH (sn:SubstanceName)
       DETACH DELETE sn
       RETURN count(sn) as deletedNames`
    );
    const deletedNames = nameResult.records[0]?.get('deletedNames') || 0;
    logger.log(`  Deleted ${deletedNames} SubstanceName nodes`);
    
    // Delete RecommendedName nodes and their relationships (from NSL)
    const recommendedNameResult = await session.run(
      `MATCH (rn:RecommendedName)
       DETACH DELETE rn
       RETURN count(rn) as deletedRecommendedNames`
    );
    const deletedRecommendedNames = recommendedNameResult.records[0]?.get('deletedRecommendedNames') || 0;
    logger.log(`  Deleted ${deletedRecommendedNames} RecommendedName nodes`);
    
    // Delete Substance nodes and their relationships (unified from both sources)
    const substanceResult = await session.run(
      `MATCH (s:Substance)
       DETACH DELETE s
       RETURN count(s) as deletedSubstances`
    );
    const deletedSubstances = substanceResult.records[0]?.get('deletedSubstances') || 0;
    logger.log(`  Deleted ${deletedSubstances} Substance nodes`);
    
    logger.log('Successfully deleted all substance data');
  } finally {
    await session.close();
  }
}
