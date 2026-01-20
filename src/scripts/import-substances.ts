/**
 * Script to import both SEnsl_other.xml and SEnsl_ssi.xml into Neo4j
 * Run with: yarn import:substances
 */

// Load environment variables from .env.local
import { config } from 'dotenv';
import { resolve } from 'path';

// Load .env.local file
config({ path: resolve(process.cwd(), '.env.local') });

import { readSEnslOtherFromDataSources } from '@/lib/xml-parser/substances';
import { readSEnslSsiFromDataSources } from '@/lib/xml-parser/ssi';
import { mergeNSLSubstances } from '@/lib/neo4j/substances';
import { mergeSSISubstances } from '@/lib/neo4j/ssi-substances';
import { createSubstanceIndexes } from '@/lib/neo4j/indexes';
import { closeDriver } from '@/lib/neo4j';
import { logger } from '@/config/logger';

async function main() {
  const startTime = Date.now();
  try {
    logger.log('Starting import of all substance files...\n');
    
    // Create indexes before importing (only need to do this once)
    await createSubstanceIndexes();
    logger.log('');
    
    // Import NSL substances (SEnsl_other.xml)
    logger.log('=== Importing SEnsl_other.xml ===');
    const nslReadStartTime = Date.now();
    const nslEnvelope = readSEnslOtherFromDataSources();
    const nslReadDuration = Date.now() - nslReadStartTime;
    
    logger.log(`Found ${nslEnvelope.NSL_Substance.length} NSL substances`);
    logger.log(`Reading took: ${nslReadDuration}ms\n`);

    logger.log('Merging NSL substances into Neo4j...');
    const nslMergeStartTime = Date.now();
    await mergeNSLSubstances(nslEnvelope.NSL_Substance);
    const nslMergeDuration = Date.now() - nslMergeStartTime;
    const nslTotalDuration = Date.now() - startTime;
    
    const nslMergeSeconds = (nslMergeDuration / 1000).toFixed(2);
    const nslTotalSeconds = (nslTotalDuration / 1000).toFixed(2);
    logger.log(`Successfully imported SEnsl_other.xml! (${nslMergeSeconds}s / ${nslTotalSeconds}s)\n`);
    
    // Import SSI substances (SEnsl_ssi.xml)
    logger.log('=== Importing SEnsl_ssi.xml ===');
    const ssiReadStartTime = Date.now();
    const ssiEnvelope = readSEnslSsiFromDataSources();
    const ssiReadDuration = Date.now() - ssiReadStartTime;
    
    logger.log(`Found ${ssiEnvelope.substance.length} SSI substances`);
    logger.log(`Reading took: ${ssiReadDuration}ms\n`);

    logger.log('Merging SSI substances into Neo4j...');
    const ssiMergeStartTime = Date.now();
    await mergeSSISubstances(ssiEnvelope.substance);
    const ssiMergeDuration = Date.now() - ssiMergeStartTime;
    const ssiTotalDuration = Date.now() - startTime;
    
    const ssiMergeSeconds = (ssiMergeDuration / 1000).toFixed(2);
    const ssiTotalSeconds = (ssiTotalDuration / 1000).toFixed(2);
    logger.log(`Successfully imported SEnsl_ssi.xml! (${ssiMergeSeconds}s / ${ssiTotalSeconds}s)\n`);
    
    const totalDuration = Date.now() - startTime;
    const totalSeconds = (totalDuration / 1000).toFixed(2);
    logger.log(`=== Total import time: ${totalSeconds}s ===`);
  } catch (error) {
    logger.error('Error importing substances:', error);
    process.exit(1);
  } finally {
    await closeDriver();
  }
}

main();
