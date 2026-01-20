"use client"

import { useState } from "react"

export default function QueryDebugger() {
  const [query, setQuery] = useState("MATCH (n) RETURN n LIMIT 10")
  const [results, setResults] = useState<string>("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const executeQuery = async () => {
    setLoading(true)
    setError(null)
    setResults("")

    try {
      const response = await fetch("/api/query", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ query }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || "Query execution failed")
      }

      const data = await response.json()
      setResults(JSON.stringify(data, null, 2))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error")
      setResults("")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem", padding: "1rem" }}>
      <h2 style={{ margin: 0 }}>Cypher Query Debugger</h2>
      
      <div>
        <label htmlFor="query" style={{ display: "block", marginBottom: "0.5rem" }}>
          Cypher Query:
        </label>
        <textarea
          id="query"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{
            width: "100%",
            minHeight: "100px",
            fontFamily: "monospace",
            padding: "0.5rem",
            fontSize: "14px",
          }}
          placeholder="Enter your Cypher query here..."
        />
      </div>

      <button
        onClick={executeQuery}
        disabled={loading || !query.trim()}
        style={{
          padding: "0.5rem 1rem",
          backgroundColor: "#0070f3",
          color: "white",
          border: "none",
          borderRadius: "4px",
          cursor: loading || !query.trim() ? "not-allowed" : "pointer",
          opacity: loading || !query.trim() ? 0.6 : 1,
        }}
      >
        {loading ? "Executing..." : "Execute Query"}
      </button>

      {error && (
        <div
          style={{
            padding: "1rem",
            backgroundColor: "#fee",
            border: "1px solid #fcc",
            borderRadius: "4px",
            color: "#c00",
          }}
        >
          <strong>Error:</strong> {error}
        </div>
      )}

      {results && (
        <div>
          <label style={{ display: "block", marginBottom: "0.5rem" }}>Results:</label>
          <pre
            style={{
              padding: "1rem",
              backgroundColor: "#f5f5f5",
              border: "1px solid #ddd",
              borderRadius: "4px",
              overflow: "auto",
              maxHeight: "500px",
              fontSize: "12px",
              fontFamily: "monospace",
              color: "black",
            }}
          >
            {results}
          </pre>
        </div>
      )}
    </div>
  )
}
