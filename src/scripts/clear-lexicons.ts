import { config } from 'dotenv';
import { resolve } from 'path';
config({ path: resolve(process.cwd(), '.env.local') });

import { deleteAllLexicons } from '@/lib/neo4j-lexicon';
import { closeDriver } from '@/lib/neo4j';
import { logger } from '@/lib/logger';

async function main() {
  try {
    logger.log('Starting to clear all lexicon data...');
    await deleteAllLexicons();
    logger.log('Successfully cleared all lexicon data!');
  } catch (error) {
    logger.error('Error clearing lexicon data:', error);
    process.exit(1);
  } finally {
    await closeDriver();
  }
}

main();
