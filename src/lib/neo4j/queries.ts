import { getSession } from './index';
import { MedicalSubstance, MedicalProduct } from '@/types';

// Create or update a medical substance
export async function upsertSubstance(substance: MedicalSubstance): Promise<void> {
  const session = await getSession();
  try {
    await session.run(
      `MERGE (s:Substance {id: $id})
       SET s.name = $name,
           s.code = $code,
           s.description = $description,
           s.properties = $properties`,
      {
        id: substance.id,
        name: substance.name,
        code: substance.code || null,
        description: substance.description || null,
        properties: substance.properties || {},
      }
    );
  } finally {
    await session.close();
  }
}

// Create or update a medical product
export async function upsertProduct(product: MedicalProduct): Promise<void> {
  const session = await getSession();
  try {
    await session.run(
      `MERGE (p:Product {id: $id})
       SET p.name = $name,
           p.code = $code,
           p.description = $description,
           p.properties = $properties`,
      {
        id: product.id,
        name: product.name,
        code: product.code || null,
        description: product.description || null,
        properties: product.properties || {},
      }
    );

    // Create relationships to substances
    if (product.substances && product.substances.length > 0) {
      for (const substanceId of product.substances) {
        await session.run(
          `MATCH (p:Product {id: $productId})
           MATCH (s:Substance {id: $substanceId})
           MERGE (p)-[:CONTAINS]->(s)`,
          {
            productId: product.id,
            substanceId: substanceId,
          }
        );
      }
    }
  } finally {
    await session.close();
  }
}

// Get all nodes and relationships for graph visualization
export async function getGraphData(limit: number = 100): Promise<{
  nodes: Array<{ id: string; labels: string[]; properties: any }>;
  relationships: Array<{ start: string; end: string; type: string; properties: any }>;
}> {
  const session = await getSession();
  try {
    const result = await session.run(
      `MATCH (n)
       OPTIONAL MATCH (n)-[r]->(m)
       RETURN n, r, m
       LIMIT $limit`,
      { limit }
    );

    const nodeMap = new Map<string, { id: string; labels: string[]; properties: any }>();
    const relationships: Array<{ start: string; end: string; type: string; properties: any }> = [];

    result.records.forEach((record) => {
      const node = record.get('n');
      const rel = record.get('r');
      const targetNode = record.get('m');

      if (node) {
        nodeMap.set(node.identity.toString(), {
          id: node.identity.toString(),
          labels: node.labels,
          properties: node.properties,
        });
      }

      if (targetNode) {
        nodeMap.set(targetNode.identity.toString(), {
          id: targetNode.identity.toString(),
          labels: targetNode.labels,
          properties: targetNode.properties,
        });
      }

      if (rel) {
        relationships.push({
          start: rel.start.toString(),
          end: rel.end.toString(),
          type: rel.type,
          properties: rel.properties,
        });
      }
    });

    return {
      nodes: Array.from(nodeMap.values()),
      relationships,
    };
  } finally {
    await session.close();
  }
}
