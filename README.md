# Medical Substances Graph

A Next.js application for importing and visualizing medical substances and products in a Neo4j graph database.

## Features

- Import medical substances into Neo4j
- Import medical products with relationships to substances
- Interactive graph visualization using vis-network
- RESTful API endpoints for data operations

## Prerequisites

- Node.js 18+ and npm/yarn
- Neo4j database (local or remote)

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure Neo4j connection:
   - Copy `.env.example` to `.env`
   - Update the Neo4j connection details:
     ```
     NEO4J_URI=bolt://localhost:7687
     NEO4J_USER=neo4j
     NEO4J_PASSWORD=your-password-here
     ```

3. Start the development server:
```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser

## Project Structure

```
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── substances/    # API endpoint for importing substances
│   │   │   ├── products/      # API endpoint for importing products
│   │   │   └── graph/         # API endpoint for fetching graph data
│   │   ├── layout.tsx         # Root layout
│   │   ├── page.tsx           # Main page
│   │   └── globals.css        # Global styles
│   ├── components/
│   │   ├── GraphVisualization.tsx  # Graph visualization component
│   │   └── ImportPanel.tsx         # Import form component
│   ├── lib/
│   │   ├── neo4j.ts          # Neo4j driver configuration
│   │   └── neo4j-queries.ts  # Database query functions
│   └── types/
│       └── index.ts           # TypeScript type definitions
├── next.config.js
├── package.json
└── tsconfig.json
```

## Usage

### Importing Substances

Use the import panel on the left side of the application to add new medical substances. Each substance requires:
- ID (unique identifier)
- Name
- Code (optional)
- Description (optional)

### Importing Products

Import medical products that can be linked to substances. Each product requires:
- ID (unique identifier)
- Name
- Code (optional)
- Description (optional)
- Substance IDs (comma-separated list of substance IDs to link)

### Graph Visualization

The graph visualization automatically updates when new data is imported. You can:
- Drag nodes to rearrange the graph
- Hover over nodes to see details
- Zoom in/out using mouse wheel
- Click and drag to pan

## API Endpoints

- `POST /api/substances` - Import a medical substance
- `POST /api/products` - Import a medical product
- `GET /api/graph?limit=100` - Fetch graph data (nodes and relationships)

## Development

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint

## Technologies

- **Next.js 14** - React framework with App Router
- **TypeScript** - Type safety
- **Neo4j** - Graph database
- **vis-network** - Graph visualization library
