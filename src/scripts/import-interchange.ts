import { config } from 'dotenv';
import { resolve } from 'path';
config({ path: resolve(process.cwd(), '.env.local') });

import {
  readInterchangeSubstanceGroupsFromDataSources,
  readInterchangePharmformGroupsFromDataSources,
  readInterchangeStrengthGroupsFromDataSources,
} from '@/lib/xml-parser/interchange';
import {
  mergeInterchangeSubstanceGroups,
  mergeInterchangePharmformGroups,
  mergeInterchangeStrengthGroups,
} from '@/lib/neo4j/interchange';
import { createInterchangeIndexes } from '@/lib/neo4j/indexes';
import { closeDriver } from '@/lib/neo4j';
import { logger } from '@/config/logger';

async function main() {
  const startTime = Date.now();
  try {
    logger.log('Starting import of interchange group files...\n');
    
    await createInterchangeIndexes();
    logger.log('');
    
    // Import in order: substance groups first, then pharmform (references substance), then strength (references pharmform)
    logger.log('=== Importing interchange-substance-group.xml ===');
    const substanceReadStartTime = Date.now();
    const substanceGroups = readInterchangeSubstanceGroupsFromDataSources();
    const substanceReadDuration = Date.now() - substanceReadStartTime;
    
    const substanceCount = Array.isArray(substanceGroups['interchange-substance-group'])
      ? substanceGroups['interchange-substance-group'].length
      : 1;
    logger.log(`Found ${substanceCount} substance groups`);
    logger.log(`Reading took: ${substanceReadDuration}ms\n`);
    
    logger.log('Merging substance groups into Neo4j...');
    const substanceMergeStartTime = Date.now();
    await mergeInterchangeSubstanceGroups(substanceGroups);
    const substanceMergeDuration = Date.now() - substanceMergeStartTime;
    const substanceTotalDuration = Date.now() - startTime;
    
    const substanceMergeSeconds = (substanceMergeDuration / 1000).toFixed(2);
    const substanceTotalSeconds = (substanceTotalDuration / 1000).toFixed(2);
    logger.log(`Successfully imported substance groups! (${substanceMergeSeconds}s / ${substanceTotalSeconds}s)\n`);
    
    logger.log('=== Importing interchange-pharmform-group.xml ===');
    const pharmformReadStartTime = Date.now();
    const pharmformGroups = readInterchangePharmformGroupsFromDataSources();
    const pharmformReadDuration = Date.now() - pharmformReadStartTime;
    
    const pharmformCount = Array.isArray(pharmformGroups['interchange-pharmform-group'])
      ? pharmformGroups['interchange-pharmform-group'].length
      : 1;
    logger.log(`Found ${pharmformCount} pharmform groups`);
    logger.log(`Reading took: ${pharmformReadDuration}ms\n`);
    
    logger.log('Merging pharmform groups into Neo4j...');
    const pharmformMergeStartTime = Date.now();
    await mergeInterchangePharmformGroups(pharmformGroups);
    const pharmformMergeDuration = Date.now() - pharmformMergeStartTime;
    const pharmformTotalDuration = Date.now() - startTime;
    
    const pharmformMergeSeconds = (pharmformMergeDuration / 1000).toFixed(2);
    const pharmformTotalSeconds = (pharmformTotalDuration / 1000).toFixed(2);
    logger.log(`Successfully imported pharmform groups! (${pharmformMergeSeconds}s / ${pharmformTotalSeconds}s)\n`);
    
    logger.log('=== Importing interchange-strength-group.xml ===');
    const strengthReadStartTime = Date.now();
    const strengthGroups = readInterchangeStrengthGroupsFromDataSources();
    const strengthReadDuration = Date.now() - strengthReadStartTime;
    
    const strengthCount = Array.isArray(strengthGroups['interchange-strength-group'])
      ? strengthGroups['interchange-strength-group'].length
      : 1;
    logger.log(`Found ${strengthCount} strength groups`);
    logger.log(`Reading took: ${strengthReadDuration}ms\n`);
    
    logger.log('Merging strength groups into Neo4j...');
    const strengthMergeStartTime = Date.now();
    await mergeInterchangeStrengthGroups(strengthGroups);
    const strengthMergeDuration = Date.now() - strengthMergeStartTime;
    const strengthTotalDuration = Date.now() - startTime;
    
    const strengthMergeSeconds = (strengthMergeDuration / 1000).toFixed(2);
    const strengthTotalSeconds = (strengthTotalDuration / 1000).toFixed(2);
    logger.log(`Successfully imported strength groups! (${strengthMergeSeconds}s / ${strengthTotalSeconds}s)\n`);
    
    const totalDuration = Date.now() - startTime;
    const totalSeconds = (totalDuration / 1000).toFixed(2);
    logger.log(`=== Total import time: ${totalSeconds}s ===`);
  } catch (error) {
    logger.error('Error importing interchange groups:', error);
    process.exit(1);
  } finally {
    await closeDriver();
  }
}

main();
