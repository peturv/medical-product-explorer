export type DBConfig = {
  uri: string;
  user: string;
  password: string;
};

export function dbConfig(): DBConfig {
  const result = {
    uri: process.env.NEO4J_URI || 'bolt://localhost:7687',
    user: process.env.NEO4J_USER || 'neo4j',
    password: process.env.NEO4J_PASSWORD || '',
  };

  if ((result?.password?.trim() ?? '').length === 0) {
    console.warn('Warning: NEO4J_PASSWORD is not set. Using empty password.');
  }

  return result;
}