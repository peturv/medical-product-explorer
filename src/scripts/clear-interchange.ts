import { config } from 'dotenv';
import { resolve } from 'path';
config({ path: resolve(process.cwd(), '.env.local') });

import { deleteAllInterchangeGroups } from '@/lib/neo4j/interchange';
import { closeDriver } from '@/lib/neo4j';
import { logger } from '@/config/logger';

async function main() {
  try {
    logger.log('Starting to clear all interchange group data...');
    await deleteAllInterchangeGroups();
    logger.log('Successfully cleared all interchange group data!');
  } catch (error) {
    logger.error('Error clearing interchange group data:', error);
    process.exit(1);
  } finally {
    await closeDriver();
  }
}

main();
