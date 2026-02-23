import neo4j, { Driver, Session } from 'neo4j-driver';
import { dbConfig } from '@/config';

let driver: Driver | null = null;

export function getDriver(): Driver {
  if (!driver) {
    const { uri, user, password } = dbConfig();
    driver = neo4j.driver(uri, neo4j.auth.basic(user, password));
  }

  return driver;
}

export async function getSession(): Promise<Session> {
  const driver = getDriver();
  return driver.session();
}

export async function closeDriver(): Promise<void> {
  if (driver) {
    await driver.close();
    driver = null;
  }
}

// Test connection function
export async function testConnection(): Promise<boolean> {
  try {
    const session = await getSession();
    await session.run('RETURN 1 as test');
    await session.close();
    return true;
  } catch (error) {
    console.error('Neo4j connection error:', error);
    return false;
  }
}
