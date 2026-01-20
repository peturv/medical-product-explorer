import { NextRequest } from "next/server"
import { GET as getMetadata } from "../metadata/route"

/**
 * FHIR CapabilityStatement endpoint (alias for metadata)
 * Returns a CapabilityStatement describing this server's capabilities
 * 
 * GET /api/fhir/CapabilityStatement
 */
export async function GET(request: NextRequest) {
  // Simply delegate to the metadata endpoint so logic is defined in one place
  return getMetadata(request)
}
