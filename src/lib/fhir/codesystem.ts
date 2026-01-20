import { fhirR5 } from "@/types/fhir"
import { getSession } from "@/lib/neo4j"
import { CodeSystemNode, ConceptNode, DesignationNode } from "@/types/neo4j"

/**
 * Get a CodeSystem from Neo4j by name
 */
export async function getCodeSystemByName(name: string): Promise<{
  codeSystem: CodeSystemNode | null
  concepts: Array<{
    concept: ConceptNode
    designations: DesignationNode[]
  }>
}> {
  const session = await getSession()
  try {
    // Get the CodeSystem node
    const codeSystemResult = await session.run(
      `MATCH (cs:CodeSystem {name: $name})
       RETURN cs`,
      { name }
    )

    if (codeSystemResult.records.length === 0) {
      return { codeSystem: null, concepts: [] }
    }

    const codeSystemRecord = codeSystemResult.records[0]
    const codeSystemNode = codeSystemRecord.get("cs")
    const codeSystem: CodeSystemNode = {
      identity: codeSystemNode.identity.toString(),
      name: codeSystemNode.properties.name,
      reference: codeSystemNode.properties.reference || undefined,
      updatedAt: codeSystemNode.properties.updatedAt,
    }

    // Get all concepts with their designations
    const conceptsResult = await session.run(
      `MATCH (cs:CodeSystem {name: $name})-[:HAS_CONCEPT]->(concept:Concept)
       OPTIONAL MATCH (concept)-[:HAS_DESIGNATION]->(designation:Designation)
       RETURN concept,
              collect(DISTINCT designation) as designations
       ORDER BY concept.code`,
      { name }
    )

    const concepts = conceptsResult.records.map((record) => {
      const conceptNode = record.get("concept")
      const designationNodes = record.get("designations").filter((d: any) => d !== null)

      return {
        concept: {
          identity: conceptNode.identity.toString(),
          code: conceptNode.properties.code,
          codeSystem: conceptNode.properties.codeSystem,
          fromDate: conceptNode.properties.fromDate || undefined,
          throughDate: conceptNode.properties.throughDate || undefined,
          updatedAt: conceptNode.properties.updatedAt,
        } as ConceptNode,
        designations: designationNodes.map((d: any) => ({
          identity: d.identity.toString(),
          conceptCode: d.properties.conceptCode,
          codeSystem: d.properties.codeSystem,
          value: d.properties.value,
          language: d.properties.language,
          updatedAt: d.properties.updatedAt,
        })) as DesignationNode[],
      }
    })

    return { codeSystem, concepts }
  } finally {
    await session.close()
  }
}

/**
 * Convert Neo4j CodeSystem data to FHIR CodeSystem resource
 */
export function convertToFhirCodeSystem(
  codeSystem: CodeSystemNode,
  concepts: Array<{ concept: ConceptNode; designations: DesignationNode[] }>,
  baseUrl: string
): fhirR5.CodeSystem {
  // Build the URL for this CodeSystem
  // Use the reference if available, otherwise construct from name
  const url = codeSystem.reference || `${baseUrl}/api/fhir/CodeSystem/${codeSystem.name}`

  // Convert concepts to FHIR concepts
  const fhirConcepts: fhirR5.CodeSystemConcept[] = concepts.map(({ concept, designations }) => {
    const fhirConcept: fhirR5.CodeSystemConcept = {
      code: concept.code,
    }

    // Add display from designations (prefer English, fallback to first)
    const englishDesignation = designations.find((d) => d.language === "en")
    const displayDesignation = englishDesignation || designations[0]
    if (displayDesignation) {
      fhirConcept.display = displayDesignation.value
    }

    // Add all designations
    if (designations.length > 0) {
      fhirConcept.designation = designations.map((d) => ({
        language: d.language,
        value: d.value,
      }))
    }

    // Note: fromDate and throughDate are stored in Neo4j but not part of standard
    // FHIR CodeSystem concept structure. They could be added as extensions if needed.

    return fhirConcept
  })

  const fhirCodeSystem: fhirR5.CodeSystem = {
    resourceType: "CodeSystem",
    id: codeSystem.name,
    url: url,
    name: codeSystem.name,
    status: "active",
    content: "complete",
    concept: fhirConcepts,
  }

  return fhirCodeSystem
}
