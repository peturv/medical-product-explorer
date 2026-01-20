/**
 * Script to clear all substance data from Neo4j database
 * Run with: yarn clear:substances
 * 
 * WARNING: This will delete ALL Substance, RecommendedName, SubstanceName, and SubstanceCode nodes!
 */

// Load environment variables from .env.local
import { config } from 'dotenv';
import { resolve } from 'path';

// Load .env.local file
config({ path: resolve(process.cwd(), '.env.local') });

import { deleteAllSubstances } from '@/lib/neo4j/substances';
import { closeDriver } from '@/lib/neo4j';

async function main() {
  try {
    await deleteAllSubstances();
    console.log('All substance data cleared successfully!');
  } catch (error) {
    console.error('Failed to clear substance data:', error);
    process.exit(1);
  } finally {
    await closeDriver();
  }
}

main();
