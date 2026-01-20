import { fhirR5 } from "@/types/fhir"
import { codeSystemCapabilities } from "@/app/api/fhir/CodeSystem/route"
import { substanceCapabilities } from "@/app/api/fhir/Substance/route"
import { medicationCapabilities } from "@/app/api/fhir/Medication/route"

/**
 * Generate the CapabilityStatement for this FHIR server
 * Imports resource capabilities from their respective route files
 */
export function generateCapabilityStatement(baseUrl: string): fhirR5.CapabilityStatement {
  return {
    resourceType: "CapabilityStatement",
    id: "capability-statement",
    status: "active",
    kind: "instance",
    date: new Date().toISOString(),
    publisher: "Medical Substances Graph API",
    description: "FHIR R5 API for medical substances and products stored in Neo4j graph database",
    software: {
      name: "Medical Substances Graph API",
      version: "0.1.0",
    },
    implementation: {
      description: "Next.js API with Neo4j backend",
      url: `${baseUrl}/api/fhir`,
    },
    fhirVersion: "5.0.0",
    format: ["application/fhir+json", "application/fhir+xml"],
    rest: [
      {
        mode: "server",
        resource: [
          codeSystemCapabilities,
          substanceCapabilities,
          medicationCapabilities,
        ],
      },
    ],
  }
}
