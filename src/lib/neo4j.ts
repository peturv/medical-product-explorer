import neo4j, { Driver, Session } from 'neo4j-driver';

let driver: Driver | null = null;

export function getDriver(): Driver {
  if (!driver) {
    const uri = process.env.NEO4J_URI || 'bolt://localhost:7687';
    const user = process.env.NEO4J_USER || 'neo4j';
    const password = process.env.NEO4J_PASSWORD || '';

    if (!password) {
      console.warn('Warning: NEO4J_PASSWORD is not set. Using empty password.');
    }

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
