/**
 * Script to import SEnsl_ssi.xml into Neo4j
 * Run with: yarn import:sensl-ssi
 */

// Load environment variables from .env.local
import { config } from 'dotenv';
import { resolve } from 'path';

// Load .env.local file
config({ path: resolve(process.cwd(), '.env.local') });

import { readSEnslSsiFromDataSources } from '@/lib/xml-parser-ssi';
import { mergeSSISubstances, createSSISubstanceIndexes } from '@/lib/neo4j-ssi-substances';
import { closeDriver } from '@/lib/neo4j';

async function main() {
  const startTime = Date.now();
  try {
    console.log('Starting import of SEnsl_ssi.xml...\n');
    
    // Create indexes before importing
    await createSSISubstanceIndexes();
    console.log('');
    
    console.log('Reading SEnsl_ssi.xml...');
    const readStartTime = Date.now();
    const envelope = readSEnslSsiFromDataSources();
    const readDuration = Date.now() - readStartTime;
    
    console.log(`Found ${envelope.substance.length} SSI substances`);
    console.log(`Reading took: ${readDuration}ms\n`);

    console.log('Merging into Neo4j...');
    const mergeStartTime = Date.now();
    await mergeSSISubstances(envelope.substance);
    const mergeDuration = Date.now() - mergeStartTime;
    const totalDuration = Date.now() - startTime;
    
    const mergeSeconds = (mergeDuration / 1000).toFixed(2);
    const totalSeconds = (totalDuration / 1000).toFixed(2);
    console.log(`\nSuccessfully imported SEnsl_ssi.xml! (${mergeSeconds}s / ${totalSeconds}s)`);
  } catch (error) {
    console.error('Error importing SEnsl_ssi.xml:', error);
    process.exit(1);
  } finally {
    await closeDriver();
  }
}

main();
