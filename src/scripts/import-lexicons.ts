import { config } from 'dotenv';
import { resolve } from 'path';
config({ path: resolve(process.cwd(), '.env.local') });

import { getLexiconFiles, readLexiconFromDataSources } from '@/lib/xml-parser-lexicon';
import { mergeLexicons, createLexiconIndexes } from '@/lib/neo4j-lexicon';
import { closeDriver } from '@/lib/neo4j';
import { logger } from '@/lib/logger';
import { CommonLexicon } from '@/types/npl-lexicon';

async function main() {
  const startTime = Date.now();
  try {
    logger.log('Starting import of lexicon files...\n');
    
    await createLexiconIndexes();
    logger.log('');
    
    // Get all lexicon files
    const files = getLexiconFiles();
    
    logger.log(`Found ${files.length} lexicon files\n`);
    
    logger.log('Reading lexicon files...');
    const readStartTime = Date.now();
    const lexicons: Array<CommonLexicon> = [];
    const skippedFiles: string[] = [];
    
    for (const filename of files) {
      try {
        const lexicon = readLexiconFromDataSources(filename);
        if (lexicon === null) {
          skippedFiles.push(filename);
          logger.log(`Skipping ${filename} - root element is not commonLexicon`);
        } else {
          lexicons.push(lexicon);
        }
      } catch (error) {
        logger.error(`Error reading ${filename}:`, error);
        throw error;
      }
    }
    const readDuration = Date.now() - readStartTime;
    
    if (skippedFiles.length > 0) {
      logger.log(`\nSkipped ${skippedFiles.length} file(s) (not commonLexicon):`);
      skippedFiles.forEach(filename => logger.log(`  - ${filename}`));
      logger.log('');
    }
    
    logger.log(`Read ${lexicons.length} lexicons`);
    logger.log(`Reading took: ${readDuration}ms\n`);

    logger.log('Merging lexicons into Neo4j...');
    const mergeStartTime = Date.now();
    await mergeLexicons(lexicons);
    const mergeDuration = Date.now() - mergeStartTime;
    const totalDuration = Date.now() - startTime;
    
    const mergeSeconds = (mergeDuration / 1000).toFixed(2);
    const totalSeconds = (totalDuration / 1000).toFixed(2);
    logger.log(`Successfully imported ${lexicons.length} lexicons! (${mergeSeconds}s / ${totalSeconds}s)\n`);
  } catch (error) {
    logger.error('Error importing lexicons:', error);
    process.exit(1);
  } finally {
    await closeDriver();
  }
}

main();
