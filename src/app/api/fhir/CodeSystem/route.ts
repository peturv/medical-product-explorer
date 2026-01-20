import { fhirR5 } from "@/types/fhir"

/**
 * CodeSystem resource capabilities
 * Declares what interactions and search parameters are supported
 */
export const codeSystemCapabilities: fhirR5.CapabilityStatementResource = {
  type: "CodeSystem",
  profile: "http://hl7.org/fhir/StructureDefinition/CodeSystem",
  interaction: [
    { code: "read" },
    { code: "search-type" },
  ],
  searchParam: [
    {
      name: "name",
      type: "string",
      documentation: "Name of the code system",
    },
    {
      name: "url",
      type: "uri",
      documentation: "The canonical URL of the code system",
    },
  ],
}

/**
 * CodeSystem resource endpoint
 * GET /api/fhir/CodeSystem
 * GET /api/fhir/CodeSystem/{id}
 */
export async function GET() {
  // TODO: Implement CodeSystem resource retrieval
  return Response.json({ message: "CodeSystem endpoint - not yet implemented" })
}
