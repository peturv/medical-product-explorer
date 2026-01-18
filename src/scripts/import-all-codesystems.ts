/**
 * Script to import all code systems from the codesystems directory into Neo4j
 * Run with: yarn import:all-codesystems
 */

// Load environment variables from .env.local
import { config } from 'dotenv';
import { resolve } from 'path';

// Load .env.local file
config({ path: resolve(process.cwd(), '.env.local') });

import { importAllCodeSystems } from '@/lib/codesystem-import';
import { closeDriver } from '@/lib/neo4j';

async function main() {
  try {
    console.log('Starting import of all code systems...\n');
    await importAllCodeSystems();
    console.log('\nSuccessfully imported all code systems!');
  } catch (error) {
    console.error('Error importing code systems:', error);
    process.exit(1);
  } finally {
    await closeDriver();
  }
}

main();
