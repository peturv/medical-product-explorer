/**
 * Script to import all code systems from the codesystems directory into Neo4j
 * Run with: yarn import:codesystems
 */

// Load environment variables from .env.local
import { config } from 'dotenv';
import { resolve } from 'path';
config({ path: resolve(process.cwd(), '.env.local') });

import { readdirSync } from 'fs';
import { join } from 'path';
import { readCodeSystemFromDataSources } from '@/lib/xml-parser/codesystem';
import { mergeCodeSystem } from '@/lib/neo4j/codesystem';
import { createCodeSystemIndexes } from '@/lib/neo4j/indexes';
import { closeDriver } from '@/lib/neo4j';
import { logger } from '@/config/logger';

/**
 * Get all XML files in the codesystems directory
 */
function getCodeSystemFiles(): string[] {
  const codesystemsPath = join(process.cwd(), 'data_sources', 'sensl-v2.0', 'codesystems');
  const files = readdirSync(codesystemsPath);
  return files.filter(file => file.endsWith('.xml'));
}

async function main() {
  const startTime = Date.now();
  try {
    logger.log('Starting import of all code systems...\n');
    
    // Create indexes before importing (only once)
    await createCodeSystemIndexes();
    logger.log('');
    
    const files = getCodeSystemFiles();
    logger.log(`Found ${files.length} code system files to import:`);
    files.forEach(file => logger.log(`  - ${file}`));
    logger.log('');

    for (const file of files) {
      try {
        const fileStartTime = Date.now();
        logger.log(`Importing ${file}...`);
        const codeSystem = readCodeSystemFromDataSources(file);
        logger.log(`  Found code system: ${codeSystem.name}`);
        logger.log(`  Number of concepts: ${codeSystem.concepts.concept.length}`);
        
        // Don't create indexes again - already done above
        await mergeCodeSystem(codeSystem, false);
        
        const fileEndTime = Date.now();
        const fileDuration = fileEndTime - fileStartTime;
        const totalDuration = fileEndTime - startTime;
        const fileSeconds = (fileDuration / 1000).toFixed(2);
        const totalSeconds = (totalDuration / 1000).toFixed(2);
        logger.log(`  Successfully imported ${file} (${fileSeconds}s / ${totalSeconds}s)`);
      } catch (error) {
        logger.error(`  Error importing ${file}:`, error);
        throw error;
      }
    }

    const totalDuration = Date.now() - startTime;
    const totalSeconds = (totalDuration / 1000).toFixed(2);
    logger.log(`\n=== Total import time: ${totalSeconds}s ===`);
  } catch (error) {
    logger.error('Error importing code systems:', error);
    process.exit(1);
  } finally {
    await closeDriver();
  }
}

main();
