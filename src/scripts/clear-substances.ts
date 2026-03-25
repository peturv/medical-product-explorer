/**
 * Script to clear all substance data from Neo4j database
 * Run with: yarn clear:substances
 * 
 * WARNING: This will delete ALL Substance, RecommendedName, SubstanceName, and SubstanceCode nodes!
 */

import { initEnv } from '@/lib/dotenv-init';
initEnv();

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
