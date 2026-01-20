import { fhirR5 } from "@/types/fhir"

/**
 * Medication resource capabilities
 * Declares what interactions and search parameters are supported
 */
export const medicationCapabilities: fhirR5.CapabilityStatementResource = {
  type: "Medication",
  profile: "http://hl7.org/fhir/StructureDefinition/Medication",
  interaction: [
    { code: "read" },
    { code: "search-type" },
  ],
  searchParam: [
    {
      name: "identifier",
      type: "token",
      documentation: "Unique identifier for the medication",
    },
    {
      name: "code",
      type: "token",
      documentation: "A code for the medication",
    },
  ],
}

/**
 * Medication resource endpoint
 * GET /api/fhir/Medication
 * GET /api/fhir/Medication/{id}
 */
export async function GET() {
  // TODO: Implement Medication resource retrieval
  return Response.json({ message: "Medication endpoint - not yet implemented" })
}
