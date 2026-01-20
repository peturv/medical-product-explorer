import { NextRequest, NextResponse } from "next/server"
import { getCodeSystemByName, convertToFhirCodeSystem } from "@/lib/fhir/codesystem"

/**
 * CodeSystem read endpoint
 * GET /api/fhir/CodeSystem/{id}
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const baseUrl = new URL(request.url).origin

    // Get CodeSystem from Neo4j
    const { codeSystem, concepts } = await getCodeSystemByName(id)

    if (!codeSystem) {
      return NextResponse.json(
        {
          resourceType: "OperationOutcome",
          issue: [
            {
              severity: "error",
              code: "not-found",
              details: {
                text: `CodeSystem with id '${id}' not found`,
              },
            },
          ],
        },
        {
          status: 404,
          headers: {
            "Content-Type": "application/fhir+json",
          },
        }
      )
    }

    // Convert to FHIR format
    const fhirCodeSystem = convertToFhirCodeSystem(codeSystem, concepts, baseUrl)

    return NextResponse.json(fhirCodeSystem, {
      status: 200,
      headers: {
        "Content-Type": "application/fhir+json",
        "Cache-Control": "no-cache",
      },
    })
  } catch (error) {
    console.error("Error retrieving CodeSystem:", error)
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
