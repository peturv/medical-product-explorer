import { fhirR5 } from "@/types/fhir"

/**
 * Substance resource capabilities
 * Declares what interactions and search parameters are supported
 */
export const substanceCapabilities: fhirR5.CapabilityStatementResource = {
  type: "Substance",
  profile: "http://hl7.org/fhir/StructureDefinition/Substance",
  interaction: [
    { code: "read" },
    { code: "search-type" },
  ],
  searchParam: [
    {
      name: "identifier",
      type: "token",
      documentation: "Unique identifier for the substance",
    },
    {
      name: "code",
      type: "token",
      documentation: "A code for the substance",
    },
  ],
}

/**
 * Substance resource endpoint
 * GET /api/fhir/Substance
 * GET /api/fhir/Substance/{id}
 */
export async function GET() {
  // TODO: Implement Substance resource retrieval
  return Response.json({ message: "Substance endpoint - not yet implemented" })
}
