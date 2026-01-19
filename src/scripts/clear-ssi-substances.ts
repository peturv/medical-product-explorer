/**
 * Script to clear all SSI substance data from Neo4j database
 * Run with: yarn clear:ssi-substances
 * 
 * WARNING: This will delete ALL SSISubstance, SubstanceName, SubstanceCode, and SubstanceVersion nodes!
 */

// Load environment variables from .env.local
import { config } from 'dotenv';
import { resolve } from 'path';

// Load .env.local file
config({ path: resolve(process.cwd(), '.env.local') });

import { deleteSSISubstances } from '@/lib/neo4j-ssi-substances';
import { closeDriver } from '@/lib/neo4j';

async function main() {
  try {
    await deleteSSISubstances();
    console.log('SSI substance data cleared successfully!');
  } catch (error) {
    console.error('Failed to clear SSI substance data:', error);
    process.exit(1);
  } finally {
    await closeDriver();
  }
}

main();
