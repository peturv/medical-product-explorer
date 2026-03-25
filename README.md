# Medical Substances Graph

A Next.js application for importing and visualizing medical substances and products in a Neo4j graph database.

## Quickstart
Prepares the project, starts up a neo4j instance and populates with current data:

```bash
cp .env-example .env.local && echo 'CONCURRENCY_LIMIT=20' >> .env.local
yarn install
docker compose up -d
yarn download
yarn import
```

The product files can take 10-20 seconds to read and 30-60 seconds to process/merge. If the merging is taking too long (each batch should take around a second or less) try decreasing the CONCURRENCY_LIMIT in .env.local 

After this, go to http://localhost:7474 and log in with:
* username `neo4j`
* password `a_more_secure_password_should_be_used`

## Teardown

To tear down the docker instance (deleting all files).
```bash
docker compose down --volumes
rm -rf ./data_sources # Assuming you are using the default data source folder.
```

You can append the flag `--rmi all` to the docker compose down command to also remove the docker images from the local registry.

## Features

- Import medical code systems, lexicons, substances, and products into Neo4j
- FHIR R5 compliant API endpoints for healthcare data access
- Batch import processing with configurable batch sizes
- Cypher query debugging interface
- Comprehensive type safety with TypeScript interfaces for all XML schemas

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
yarn install
```

2. Configure environment variables:
   - Copy `.env-example` to `.env.local`
   - Update the configuration values (see [Environment Variables](#environment-variables) below)

3. Start the development server:
```bash
yarn dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser

## Project Structure

```
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── fhir/              # FHIR R5 API endpoints
│   │   │   │   ├── CodeSystem/    # CodeSystem resource endpoints
│   │   │   │   ├── Substance/     # Substance resource endpoints
│   │   │   │   ├── Medication/    # Medication resource endpoints
│   │   │   │   ├── metadata/      # CapabilityStatement endpoint
│   │   │   │   └── route.ts       # Base FHIR endpoint
│   │   │   └── query/             # Cypher query debug endpoint
│   │   ├── layout.tsx             # Root layout
│   │   ├── page.tsx               # Main page
│   │   └── globals.css            # Global styles
│   ├── components/                # React components
│   ├── config/                    # Configuration files
│   ├── lib/                       # Core library code
│   │   ├── fhir/                  # FHIR resource conversion
│   │   ├── neo4j/                 # Neo4j database operations
│   │   └── xml-parser/            # XML parsing utilities
│   ├── scripts/                   # Import and clear scripts
│   └── types/                     # TypeScript type definitions
│       ├── xsd/                   # XSD schema interfaces
│       └── fhir/                  # FHIR R5 type exports
├── compose/                       # Docker Compose configuration
├── data_sources/                  # Source XML data files
├── next.config.js
├── package.json
└── tsconfig.json
```

## Usage

### Importing Data

Data is imported via command-line scripts. All imports should be run in order:

1. **Import Code Systems** (SEnsl code systems):
   ```bash
   yarn import:codesystems
   ```

2. **Import Lexicons** (NPL lexicons, interchange groups, organizations):
   ```bash
   yarn import:lexicons
   ```

3. **Import Substances** (NSL and SSI substances):
   ```bash
   yarn import:substances
   ```

4. **Import Products** (NPL products):
   ```bash
   yarn import:products
   ```

Or import everything at once:
```bash
yarn import:all
```

### Clearing Data

Clear specific data types:
- `yarn clear:codesystems` - Clear all code systems
- `yarn clear:lexicons` - Clear all lexicons
- `yarn clear:substances` - Clear all substances
- `yarn clear:products` - Clear all products
- `yarn clear:all` - Clear everything

### Query Debugging

Use the QueryDebugger component on the main page to execute Cypher queries and view results.

## API Endpoints

### FHIR R5 Endpoints

- `GET /api/fhir/metadata` - CapabilityStatement (server capabilities)
- `GET /api/fhir/CapabilityStatement` - Alias for metadata endpoint
- `GET /api/fhir/CodeSystem/{id}` - Read a CodeSystem resource by name
- `GET /api/fhir/CodeSystem` - Search CodeSystem resources (not yet implemented)
- `GET /api/fhir/Substance/{id}` - Read a Substance resource (not yet implemented)
- `GET /api/fhir/Medication/{id}` - Read a Medication resource (not yet implemented)

### Debug Endpoints

- `POST /api/query` - Execute Cypher queries (for debugging)

## Development

- `yarn dev` - Start development server
- `yarn build` - Build for production
- `yarn start` - Start production server
- `yarn lint` - Run ESLint

## Technologies

- **Next.js 16** - React framework with App Router
- **TypeScript** - Type safety
- **Neo4j** - Graph database
- **FHIR R5** - Healthcare data standards
- **@smile-cdr/fhirts** - FHIR R5 TypeScript library

## Data Usage

This project does not include or redistribute pharmaceutical data.

Instead, the application downloads data directly from official sources
provided by Läkemedelsverket (Swedish Medical Products Agency).

### Source data terms

For details on data usage permissions, see:

- [NSL – Substance register](https://www.lakemedelsverket.se/sv/e-tjanster-och-hjalpmedel/substans-och-produktregister/nsl#hmainbody3)
- [NPL – Product register](https://www.lakemedelsverket.se/sv/e-tjanster-och-hjalpmedel/substans-och-produktregister/npl#hmainbody5)

### Important

Use of this data may be subject to external licensing terms, including:

- SNOMED CT licensing conditions
- Geographic restrictions (e.g. certain datasets are limited to use within Sweden)

By using this application to download and process data, you are responsible
for ensuring that your usage complies with all applicable terms and regulations.
