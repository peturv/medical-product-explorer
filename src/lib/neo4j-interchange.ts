/**
 * Neo4j functions for merging NPL interchange groups
 */

import { getSession } from './neo4j';
import {
  InterchangeSubstanceGroups,
  InterchangePharmformGroups,
  InterchangeStrengthGroups,
} from '@/types/npl-interchange';
import { logger } from './logger';
import { getBatchSize } from './batch-config';

/**
 * Create indexes for interchange group nodes
 */
export async function createInterchangeIndexes(): Promise<void> {
  const session = await getSession();
  try {
    logger.log('Creating indexes for interchange groups...');
    
    await session.run('CREATE INDEX interchange_substance_group_id IF NOT EXISTS FOR (isg:InterchangeSubstanceGroup) ON (isg.groupId)');
    await session.run('CREATE INDEX interchange_pharmform_group_id IF NOT EXISTS FOR (ipg:InterchangePharmformGroup) ON (ipg.groupId)');
    await session.run('CREATE INDEX interchange_strength_group_id IF NOT EXISTS FOR (isg:InterchangeStrengthGroup) ON (isg.groupId)');
    
    logger.log('Interchange group indexes created successfully');
  } finally {
    await session.close();
  }
}

/**
 * Merge InterchangeSubstanceGroup nodes into Neo4j
 */
export async function mergeInterchangeSubstanceGroups(data: InterchangeSubstanceGroups): Promise<void> {
  const session = await getSession();
  const batchSize = getBatchSize();
  
  try {
    const groups = Array.isArray(data['interchange-substance-group'])
      ? data['interchange-substance-group']
      : [data['interchange-substance-group']];
    
    for (let i = 0; i < groups.length; i += batchSize) {
      const batch = groups.slice(i, i + batchSize);
      const groupData = batch.map(group => ({
        groupId: group['@_id'],
        name: group['interchange-substance-group-name'],
      }));
      
      await session.run(
        `UNWIND $groups AS groupData
         MERGE (group:InterchangeSubstanceGroup {groupId: groupData.groupId})
         SET group.name = groupData.name,
             group.updatedAt = datetime()`,
        { groups: groupData }
      );
      
      const processed = Math.min(i + batchSize, groups.length);
      logger.log(`  Processed ${processed}/${groups.length} substance groups...`);
    }
  } finally {
    await session.close();
  }
}

/**
 * Merge InterchangePharmformGroup nodes into Neo4j
 */
export async function mergeInterchangePharmformGroups(data: InterchangePharmformGroups): Promise<void> {
  const session = await getSession();
  const batchSize = getBatchSize();
  
  try {
    const groups = Array.isArray(data['interchange-pharmform-group'])
      ? data['interchange-pharmform-group']
      : [data['interchange-pharmform-group']];
    
    // First pass: Create all nodes
    for (let i = 0; i < groups.length; i += batchSize) {
      const batch = groups.slice(i, i + batchSize);
      const groupData = batch.map(group => ({
        groupId: group['@_id'],
        name: group['interchange-pharmform-group-name'],
        substanceGroupId: group['interchange-substance-group'],
      }));
      
      await session.run(
        `UNWIND $groups AS groupData
         MERGE (group:InterchangePharmformGroup {groupId: groupData.groupId})
         SET group.name = groupData.name,
             group.updatedAt = datetime()`,
        { groups: groupData }
      );
      
      const processed = Math.min(i + batchSize, groups.length);
      logger.log(`  Processed ${processed}/${groups.length} pharmform groups...`);
    }
    
    // Second pass: Create relationships to InterchangeSubstanceGroup
    const relationshipData = groups.map(group => ({
      pharmformGroupId: group['@_id'],
      substanceGroupId: group['interchange-substance-group'],
    })).filter(rel => rel.substanceGroupId);
    
    if (relationshipData.length > 0) {
      for (let i = 0; i < relationshipData.length; i += batchSize) {
        const batch = relationshipData.slice(i, i + batchSize);
        
        await session.run(
          `UNWIND $relationships AS relData
           MATCH (pharmform:InterchangePharmformGroup {groupId: relData.pharmformGroupId})
           MATCH (substance:InterchangeSubstanceGroup {groupId: relData.substanceGroupId})
           MERGE (pharmform)-[:HAS_SUBSTANCE_GROUP]->(substance)`,
          { relationships: batch }
        );
      }
      
      logger.log(`  Created ${relationshipData.length} relationships to substance groups`);
    }
  } finally {
    await session.close();
  }
}

/**
 * Merge InterchangeStrengthGroup nodes into Neo4j
 */
export async function mergeInterchangeStrengthGroups(data: InterchangeStrengthGroups): Promise<void> {
  const session = await getSession();
  const batchSize = getBatchSize();
  
  try {
    const groups = Array.isArray(data['interchange-strength-group'])
      ? data['interchange-strength-group']
      : [data['interchange-strength-group']];
    
    // First pass: Create all nodes
    for (let i = 0; i < groups.length; i += batchSize) {
      const batch = groups.slice(i, i + batchSize);
      const groupData = batch.map(group => ({
        groupId: group['@_id'],
        name: group['interchange-strength-group-name'],
        pharmformGroupId: group['interchange-pharmform-group'],
      }));
      
      await session.run(
        `UNWIND $groups AS groupData
         MERGE (group:InterchangeStrengthGroup {groupId: groupData.groupId})
         SET group.name = groupData.name,
             group.updatedAt = datetime()`,
        { groups: groupData }
      );
      
      const processed = Math.min(i + batchSize, groups.length);
      logger.log(`  Processed ${processed}/${groups.length} strength groups...`);
    }
    
    // Second pass: Create relationships to InterchangePharmformGroup
    const relationshipData = groups.map(group => ({
      strengthGroupId: group['@_id'],
      pharmformGroupId: group['interchange-pharmform-group'],
    })).filter(rel => rel.pharmformGroupId);
    
    if (relationshipData.length > 0) {
      for (let i = 0; i < relationshipData.length; i += batchSize) {
        const batch = relationshipData.slice(i, i + batchSize);
        
        await session.run(
          `UNWIND $relationships AS relData
           MATCH (strength:InterchangeStrengthGroup {groupId: relData.strengthGroupId})
           MATCH (pharmform:InterchangePharmformGroup {groupId: relData.pharmformGroupId})
           MERGE (strength)-[:HAS_PHARMFORM_GROUP]->(pharmform)`,
          { relationships: batch }
        );
      }
      
      logger.log(`  Created ${relationshipData.length} relationships to pharmform groups`);
    }
  } finally {
    await session.close();
  }
}

/**
 * Delete all interchange group nodes and relationships
 */
export async function deleteAllInterchangeGroups(): Promise<void> {
  const session = await getSession();
  try {
    logger.log('Deleting all interchange groups...');
    
    await session.run('MATCH (n:InterchangeSubstanceGroup) DETACH DELETE n');
    await session.run('MATCH (n:InterchangePharmformGroup) DETACH DELETE n');
    await session.run('MATCH (n:InterchangeStrengthGroup) DETACH DELETE n');
    
    logger.log('All interchange groups deleted successfully');
  } finally {
    await session.close();
  }
}
