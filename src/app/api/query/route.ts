import { NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/neo4j"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { query } = body

    if (!query || typeof query !== "string") {
      return NextResponse.json(
        { error: "Query is required and must be a string" },
        { status: 400 }
      )
    }

    const session = await getSession()
    try {
      const result = await session.run(query)
      
      // Transform Neo4j result to JSON-serializable format
      const records = result.records.map((record) => {
        const recordObj: Record<string, any> = {}
        record.keys.forEach((rawKey) => {
          
          const key = rawKey.toString()
          const value = record.get(key)
          // Convert Neo4j types to plain JavaScript
          if (value && typeof value === "object") {
            if ("identity" in value) {
              // Node or Relationship
              recordObj[key] = {
                identity: value.identity.toString(),
                labels: "labels" in value ? value.labels : undefined,
                type: "type" in value ? value.type : undefined,
                properties: value.properties,
              }
            } else if ("low" in value && "high" in value) {
              // Integer
              recordObj[key] = value.toNumber()
            } else {
              recordObj[key] = value
            }
          } else {
            recordObj[key] = value
          }
        })
        return recordObj
      })

      return NextResponse.json({
        records,
        summary: {
          query: result.summary.query.text,
          queryType: result.summary.queryType,
          counters: result.summary.counters,
        },
      })
    } finally {
      await session.close()
    }
  } catch (error) {
    console.error("Error executing query:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    )
  }
}
