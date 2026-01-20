"use client"

import QueryDebugger from "@/components/QueryDebugger"

export default function Home() {
  return (
    <main style={{ padding: "2rem", minHeight: "100vh", maxWidth: "1200px", margin: "0 auto" }}>
      <h1 style={{ marginBottom: "2rem" }}>Medical Substances Data Explorer</h1>
      <QueryDebugger />
    </main>
  )
}
