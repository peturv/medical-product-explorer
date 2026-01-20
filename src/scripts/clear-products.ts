import { config } from 'dotenv';
import { resolve } from 'path';
config({ path: resolve(process.cwd(), '.env.local') });

import { deleteAllProducts } from '@/lib/neo4j/products';
import { closeDriver } from '@/lib/neo4j';
import { logger } from '@/config/logger';

async function main() {
  try {
    logger.log('Starting to clear all product data...');
    await deleteAllProducts();
    logger.log('Successfully cleared all product data!');
  } catch (error) {
    logger.error('Error clearing product data:', error);
    process.exit(1);
  } finally {
    await closeDriver();
  }
}

main();
