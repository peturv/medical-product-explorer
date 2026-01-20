import { NextRequest, NextResponse } from "next/server"

/**
 * FHIR Base endpoint
 * Handles requests to /api/fhir
 * 
 * Routes:
 * - GET /api/fhir/metadata - Returns CapabilityStatement
 * - GET /api/fhir/CapabilityStatement - Returns CapabilityStatement (alias)
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url)
  const pathname = url.pathname

  // Redirect /api/fhir/CapabilityStatement to metadata
  if (pathname === "/api/fhir/CapabilityStatement" || pathname.endsWith("/CapabilityStatement")) {
    // This will be handled by the metadata route
    // For now, return a redirect or handle it here
    return NextResponse.redirect(new URL("/api/fhir/metadata", request.url))
  }

  // Default response for /api/fhir
  return NextResponse.json(
    {
      resourceType: "OperationOutcome",
      issue: [
        {
          severity: "information",
          code: "informational",
          details: {
            text: "FHIR API endpoint. Use /api/fhir/metadata for server capabilities.",
          },
        },
      ],
    },
    {
      status: 200,
      headers: {
        "Content-Type": "application/fhir+json",
      },
    }
  )
}
