/**
 * Script to clear all data from Neo4j database
 * Run with: yarn clear:database
 * 
 * WARNING: This will delete ALL nodes and relationships in the database!
 */

// Load environment variables from .env.local
import { config } from 'dotenv';
import { resolve } from 'path';

// Load .env.local file
config({ path: resolve(process.cwd(), '.env.local') });

import { getSession, closeDriver } from '@/lib/neo4j';

async function clearDatabase() {
  const session = await getSession();
  
  try {
    console.log('Clearing all nodes and relationships from Neo4j...');
    
    // Delete all relationships first, then all nodes
    const result = await session.run(
      `MATCH (n)
       DETACH DELETE n
       RETURN count(n) as deletedNodes`
    );
    
    const deletedCount = result.records[0]?.get('deletedNodes') || 0;
    console.log(`Successfully deleted ${deletedCount} nodes and all relationships.`);
  } catch (error) {
    console.error('Error clearing database:', error);
    throw error;
  } finally {
    await session.close();
  }
}

async function main() {
  try {
    await clearDatabase();
    console.log('Database cleared successfully!');
  } catch (error) {
    console.error('Failed to clear database:', error);
    process.exit(1);
  } finally {
    await closeDriver();
  }
}

main();
