/**
 * Script to import SEnsl_other.xml into Neo4j
 * Run with: yarn import:sensl-other
 */

// Load environment variables from .env.local
import { config } from 'dotenv';
import { resolve } from 'path';

// Load .env.local file
config({ path: resolve(process.cwd(), '.env.local') });

import { readSEnslOtherFromDataSources } from '@/lib/xml-parser-substances';
import { mergeNSLSubstances, createNSLSubstanceIndexes } from '@/lib/neo4j-substances';
import { closeDriver } from '@/lib/neo4j';

async function main() {
  const startTime = Date.now();
  try {
    console.log('Starting import of SEnsl_other.xml...\n');
    
    // Create indexes before importing
    await createNSLSubstanceIndexes();
    console.log('');
    
    console.log('Reading SEnsl_other.xml...');
    const readStartTime = Date.now();
    const envelope = readSEnslOtherFromDataSources();
    const readDuration = Date.now() - readStartTime;
    
    console.log(`Found ${envelope.NSL_Substance.length} NSL substances`);
    console.log(`Reading took: ${readDuration}ms\n`);

    console.log('Merging into Neo4j...');
    const mergeStartTime = Date.now();
    await mergeNSLSubstances(envelope.NSL_Substance);
    const mergeDuration = Date.now() - mergeStartTime;
    const totalDuration = Date.now() - startTime;
    
    const mergeSeconds = (mergeDuration / 1000).toFixed(2);
    const totalSeconds = (totalDuration / 1000).toFixed(2);
    console.log(`\nSuccessfully imported SEnsl_other.xml! (${mergeSeconds}s / ${totalSeconds}s)`);
  } catch (error) {
    console.error('Error importing SEnsl_other.xml:', error);
    process.exit(1);
  } finally {
    await closeDriver();
  }
}

main();
