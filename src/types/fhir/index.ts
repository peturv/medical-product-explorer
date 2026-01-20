/**
 * FHIR R5 TypeScript types
 * Re-exports from @smile-cdr/fhirts for clean imports
 * 
 * Usage:
 *   import { fhirR5 } from '@/types/fhir'
 *   const patient: fhirR5.Patient = { resourceType: 'Patient', ... }
 *   const codeSystem: fhirR5.CodeSystem = { resourceType: 'CodeSystem', ... }
 * 
 * Available resources include (but not limited to):
 * - fhirR5.Patient, fhirR5.Observation, fhirR5.CodeSystem, fhirR5.ValueSet
 * - fhirR5.Medication, fhirR5.MedicationKnowledge, fhirR5.Substance
 * - fhirR5.Bundle, fhirR5.OperationOutcome, etc.
 * 
 * See @smile-cdr/fhirts documentation for full list of R5 resources.
 */

// Re-export the main fhirR5 namespace which contains all R5 resource types
export { fhirR5 } from "@smile-cdr/fhirts"

// Re-export utility functions for working with FHIR resources
export { ResourceUtils, BundleUtils, QueryBuilder, PatchUtils, fhirtsConstants } from "@smile-cdr/fhirts"
