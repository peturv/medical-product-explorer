/**
 * Script to import code-status-iso.xml into Neo4j
 * Run with: npx tsx src/scripts/import-code-status-iso.ts
 * or: yarn tsx src/scripts/import-code-status-iso.ts
 */

// Load environment variables from .env.local
import { config } from 'dotenv';
import { resolve } from 'path';

// Load .env.local file
config({ path: resolve(process.cwd(), '.env.local') });

import { readCodeSystemFromDataSources } from '@/lib/xml-parser';
import { mergeCodeSystem } from '@/lib/neo4j-codesystem';
import { closeDriver } from '@/lib/neo4j';

async function main() {
  const startTime = Date.now();
  try {
    console.log('Reading code-status-iso.xml...');
    const readStartTime = Date.now();
    const codeSystem = readCodeSystemFromDataSources('code-status-iso.xml');
    const readDuration = Date.now() - readStartTime;
    
    console.log(`Found code system: ${codeSystem.name}`);
    console.log(`Number of concepts: ${codeSystem.concepts.concept.length}`);
    console.log(`Reading took: ${readDuration}ms`);

    console.log('Merging into Neo4j...');
    const mergeStartTime = Date.now();
    await mergeCodeSystem(codeSystem);
    const mergeDuration = Date.now() - mergeStartTime;
    const totalDuration = Date.now() - startTime;
    
    console.log(`Successfully imported code-status-iso.xml into Neo4j! (${mergeDuration}ms / ${totalDuration}ms)`);
  } catch (error) {
    console.error('Error importing code-status-iso.xml:', error);
    process.exit(1);
  } finally {
    await closeDriver();
  }
}

main();
