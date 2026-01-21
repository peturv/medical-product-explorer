/**
 * TypeScript interfaces for Neo4j graph data structures
 * These represent the nodes and relationships as they exist in the database
 */

// Base interface for all nodes with common properties
export interface BaseNode {
  identity: string // Neo4j internal ID (as string)
  updatedAt?: string | Date // DateTime from Neo4j
}

// Code System nodes
export interface CodeSystemNode extends BaseNode {
  name: string
  reference?: string
}

export interface ConceptNode {
  code: string
  fromDate?: string
  throughDate?: string
  // Note: codeSystem is not stored on Concept nodes
  // It can be obtained via the HAS_CONCEPT relationship to the CodeSystem node
}

export interface DesignationNode {
  value: string
  language: string
  use?: string // Designation use code (e.g., http://snomed.info/sct#900000000000003001 for fully specified name)
  // Note: conceptCode and codeSystem are not stored on Designation nodes
  // They can be obtained via the HAS_DESIGNATION relationship to the Concept node
}

// Substance nodes
export interface SubstanceNode extends BaseNode {
  seNSLid: string
  narcoticClassCode?: string
  narcoticClassCodeSystem?: string
  biologicalSubstance?: string // 'Y' | 'N'
  code?: string[] // Array of codes in format "term-id#code"
  effectiveDate?: string
  referenceComment?: string
  name?: string // Display name (seNSLid)
}

export interface SubstanceNameNode extends BaseNode {
  seNSLid: string
  nameTypeTermId: string | null
  languageCv: string
  type?: string // Format: "lv-sourceiso#<term-id>"
  status?: string // Format: "lv-codestatusiso#<term-id>"
  nameType?: string // Format: "lv-substnametypeiso#<term-id>"
  name: string
}

export interface RecommendedNameNode extends BaseNode {
  seNSLid: string
  name: string
  code: string
  codeSystem: string
}

// Product nodes
export interface ProductNode extends BaseNode {
  nplid: string
  medprodname?: string
  medprodnamelegal?: string
  strengthText?: string
  atcCode?: string
  productClass?: string
  prescription?: string
  approvalDate?: string
  withdrawalDate?: string
  salesStopped?: string // 'Y' | 'N'
  biological?: string // 'Y' | 'N'
  antimicrobial?: string // 'Y' | 'N'
  name?: string // Display name (medprodname)
}

export interface PackageNode extends BaseNode {
  nplpackid: string
  packText?: string
  otc?: string // 'Y' | 'N'
  name?: string // Display name (nplpackid)
}

export interface PharmaceuticalProductNode extends BaseNode {
  id: string
  unit?: string
}

export interface PackConditionNode extends BaseNode {
  id: string
  shelfLife?: string
  name?: string
  shelfLifeUnit?: string
  storageTemp?: string
}

// Organization nodes
export interface OrganizationNode extends BaseNode {
  id: string
  name: string
  vatNo?: string
  orgunitname?: string
  addr1?: string
  addr2?: string
  addr3?: string
  addr4?: string
  country?: string
}

// Lexicon nodes
export interface LexiconNode extends BaseNode {
  name: string
  description?: string
}

export interface TermNode extends BaseNode {
  id: string
  lexiconName: string
  en_term?: string
  en_short?: string
  sv_term?: string
  sv_short?: string
  status?: string
  edqmId?: string
  ehmId?: string
  emaId?: string
}

// Interchange group nodes
export interface InterchangeSubstanceGroupNode extends BaseNode {
  id: string
  name: string
}

export interface InterchangePharmformGroupNode extends BaseNode {
  id: string
  name: string
}

export interface InterchangeStrengthGroupNode extends BaseNode {
  id: string
  name: string
}

// Union type for all node types
export type GraphNode =
  | CodeSystemNode
  | ConceptNode
  | DesignationNode
  | SubstanceNode
  | SubstanceNameNode
  | RecommendedNameNode
  | ProductNode
  | PackageNode
  | PharmaceuticalProductNode
  | PackConditionNode
  | OrganizationNode
  | LexiconNode
  | TermNode
  | InterchangeSubstanceGroupNode
  | InterchangePharmformGroupNode
  | InterchangeStrengthGroupNode

// Relationship types
export interface BaseRelationship {
  identity: string // Neo4j internal ID (as string)
  start: string // Start node identity
  end: string // End node identity
  type: string // Relationship type
}

// Specific relationship types with properties
export interface HasDesignationRelationship extends BaseRelationship {
  type: "HAS_DESIGNATION"
  language?: string // Property on edge (if used)
}

export interface HasRecommendedNameRelationship extends BaseRelationship {
  type: "HAS_RECOMMENDED_NAME"
}

export interface HasNameRelationship extends BaseRelationship {
  type: "HAS_NAME"
}

export interface HasIngredientRelationship extends BaseRelationship {
  type: string // Dynamic: "HAS_<ingredient-role-lx.v>_INGREDIENT"
  ingredientId?: string
  quantity?: string
  role?: string
  quantityUnit?: string
  quantityUnitAlt?: string
}

export interface RelatesToRelationship extends BaseRelationship {
  type: "RELATES_TO"
}

export interface HasSubstanceRelationRelationship extends BaseRelationship {
  type: string // Dynamic: "HAS_<code>"
}

export interface HasOrganizationRelationship extends BaseRelationship {
  type: "HAS_ORGANIZATION"
  role?: string
}

export interface HasCountryRelationship extends BaseRelationship {
  type: "HAS_COUNTRY"
}

export interface HasPharmaceuticalProductRelationship extends BaseRelationship {
  type: "HAS_PHARMACEUTICAL_PRODUCT"
}

export interface IncludesRelationship extends BaseRelationship {
  type: "INCLUDES"
}

export interface HasPackConditionRelationship extends BaseRelationship {
  type: "HAS_PACK_CONDITION"
}

export interface ForPharmaceuticalProductRelationship extends BaseRelationship {
  type: "FOR_PHARMACEUTICAL_PRODUCT"
}

export interface HasPackConditionTypeRelationship extends BaseRelationship {
  type: "HAS_PACK_CONDITION_TYPE"
}

export interface HasShelfLifeUnitRelationship extends BaseRelationship {
  type: "HAS_SHELF_LIFE_UNIT"
}

export interface HasStorageTempRelationship extends BaseRelationship {
  type: "HAS_STORAGE_TEMP"
}

export interface ContainsRelationship extends BaseRelationship {
  type: "CONTAINS"
}

export interface HasSubstanceGroupRelationship extends BaseRelationship {
  type: "HAS_SUBSTANCE_GROUP"
}

export interface HasPharmformGroupRelationship extends BaseRelationship {
  type: "HAS_PHARMFORM_GROUP"
}

export interface BelongsToRelationship extends BaseRelationship {
  type: "BELONGS_TO" // Concept -> CodeSystem
}

export interface HasParentRelationship extends BaseRelationship {
  type: "HAS_PARENT" // For ATC hierarchy
}

// Union type for all relationship types
export type GraphRelationship =
  | HasDesignationRelationship
  | HasRecommendedNameRelationship
  | HasNameRelationship
  | HasIngredientRelationship
  | RelatesToRelationship
  | HasSubstanceRelationRelationship
  | HasOrganizationRelationship
  | HasCountryRelationship
  | HasPharmaceuticalProductRelationship
  | IncludesRelationship
  | HasPackConditionRelationship
  | ForPharmaceuticalProductRelationship
  | HasPackConditionTypeRelationship
  | HasShelfLifeUnitRelationship
  | HasStorageTempRelationship
  | ContainsRelationship
  | HasSubstanceGroupRelationship
  | HasPharmformGroupRelationship
  | BelongsToRelationship
  | HasParentRelationship
  | BaseRelationship // Fallback for any other relationship types

// Query result types
export interface QueryRecord {
  [key: string]: GraphNode | GraphRelationship | string | number | boolean | null | undefined
}

export interface QueryResult {
  records: QueryRecord[]
  summary: {
    query: string
    queryType: string
    counters: {
      nodesCreated?: number
      nodesDeleted?: number
      relationshipsCreated?: number
      relationshipsDeleted?: number
      propertiesSet?: number
      labelsAdded?: number
      labelsRemoved?: number
      indexesAdded?: number
      indexesRemoved?: number
      constraintsAdded?: number
      constraintsRemoved?: number
    }
  }
}

// Helper type for Neo4j result transformation
export interface Neo4jNode {
  identity: { low: number; high: number }
  labels: string[]
  properties: Record<string, any>
}

export interface Neo4jRelationship {
  identity: { low: number; high: number }
  start: { low: number; high: number }
  end: { low: number; high: number }
  type: string
  properties: Record<string, any>
}
