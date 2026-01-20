import { NextRequest, NextResponse } from "next/server"
import { generateCapabilityStatement } from "@/lib/fhir/capability-statement"

/**
 * FHIR Metadata endpoint
 * Returns a CapabilityStatement describing this server's capabilities
 * 
 * GET /api/fhir/metadata
 */
export async function GET(request: NextRequest) {
  try {
    const baseUrl = new URL(request.url).origin
    const capabilityStatement = generateCapabilityStatement(baseUrl)

    return NextResponse.json(capabilityStatement, {
      status: 200,
      headers: {
        "Content-Type": "application/fhir+json",
        "Cache-Control": "no-cache",
      },
    })
  } catch (error) {
    console.error("Error generating CapabilityStatement:", error)
    return NextResponse.json(
      {
        resourceType: "OperationOutcome",
        issue: [
          {
            severity: "error",
            code: "exception",
            details: {
              text: error instanceof Error ? error.message : "Unknown error occurred",
            },
          },
        ],
      },
      {
        status: 500,
        headers: {
          "Content-Type": "application/fhir+json",
        },
      }
    )
  }
}
