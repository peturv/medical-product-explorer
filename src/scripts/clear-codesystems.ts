import { config } from 'dotenv';
import { resolve } from 'path';
config({ path: resolve(process.cwd(), '.env.local') });

import { deleteAllCodeSystems } from '@/lib/neo4j/codesystem';
import { closeDriver } from '@/lib/neo4j';
import { logger } from '@/config/logger';

async function main() {
  try {
    logger.log('Starting to clear all code system data...');
    await deleteAllCodeSystems();
    logger.log('Successfully cleared all code system data!');
  } catch (error) {
    logger.error('Error clearing code system data:', error);
    process.exit(1);
  } finally {
    await closeDriver();
  }
}

main();
