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

## Environment Variables

The following environment variables can be configured in `.env.local`:

### Neo4j Database Configuration

- **`NEO4J_URI`** (default: `bolt://localhost:7687`)
  - The connection URI for your Neo4j database
  - Examples: `bolt://localhost:7687`, `neo4j+s://your-instance.neo4j.io`

- **`NEO4J_USER`** (default: `neo4j`)
  - Username for Neo4j authentication

- **`NEO4J_PASSWORD`** (required)
  - Password for Neo4j authentication
  - ⚠️ **Warning**: If not set, an empty password will be used (not recommended)

### Batch Configuration

- **`NEO4J_BATCH_SIZE`** (default: `1000`)
  - Number of items to process in each batch during imports
  - Used for all batch operations (substances, code systems, etc.)
  - Adjust based on your database performance and memory constraints

### Logging Configuration

- **`NODE_ENV`** (optional)
  - Set to `production` to disable development logging
  - When `NODE_ENV=production`, only errors are logged
  - Default behavior: logging enabled (development mode)

- **`LOG_LEVEL`** (optional)
  - Override logging behavior regardless of `NODE_ENV`
  - If set, logging will be enabled even in production

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables:
   - Copy `.env-example` to `.env.local`
   - Update the configuration values (see [Environment Variables](#environment-variables) below)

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
