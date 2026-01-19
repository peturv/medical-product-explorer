/**
 * Script to clear all NSL substance data from Neo4j database
 * Run with: yarn clear:nsl-substances
 * 
 * WARNING: This will delete ALL NSLSubstance and RecommendedName nodes!
 */

// Load environment variables from .env.local
import { config } from 'dotenv';
import { resolve } from 'path';

// Load .env.local file
config({ path: resolve(process.cwd(), '.env.local') });

import { deleteNSLSubstances } from '@/lib/neo4j-substances';
import { closeDriver } from '@/lib/neo4j';

async function main() {
  try {
    await deleteNSLSubstances();
    console.log('NSL substance data cleared successfully!');
  } catch (error) {
    console.error('Failed to clear NSL substance data:', error);
    process.exit(1);
  } finally {
    await closeDriver();
  }
}

main();
