/**
 * TypeScript interfaces for NPL (National Product List) medical product schema
 * Based on npl-schema_12.2.xsd and mpa-definitions_12.2.xsd
 * Namespaces:
 * - npl: urn:schemas-npl:instance:12
 * - mpa: urn:schemas-npl:mpa:12
 * - lx: urn:schemas-npl:lexicon:5
 */

// Base types for lexicon references (elements with v and lexicon attributes)
export interface LexiconReference {
  '@_v': string;
  '@_lexicon'?: string;
}

// NPL ID type (14 digits: YYYYMMDD0NNNNN)
export type NplIdType = string; // Pattern: [0-9]{14}

// NPL Package ID type (14 digits: YYYYMMDD1NNNNN)
export type NplPackIdType = string; // Pattern: [0-9]{14}

// Ingredient ID type (18 characters)
export type IngredientIdType = string; // Pattern: [0-9A-Z]{18}

// Pharmaceutical Product ID type (18 characters)
export type PharmaceuticalProductIdType = string; // Pattern: [0-9A-Z]{18}

// Approval Number types
export interface ApprovalNumber {
  semano?: string; // Deprecated, 1-10 chars
  'nat-ma-no'?: string; // 3-10 chars
  eumano?: string; // 11-12 chars, pattern: EU/[1-2]/[0-9]{2}/[0-9]{3,4}
}

// UPD ID types
export interface UpdIdL1 {
  '@_v': string; // UUID pattern
  '@_specifyingtext'?: string; // 1-100 chars
}

export interface UpdIdL2 {
  '@_v': string; // 12 digits
  '@_specifyingtext'?: string; // 1-100 chars
}

export interface UpdIdL3 {
  '@_v': string; // UUID pattern
}

export interface UpdId {
  updidL1: UpdIdL1[];
  updidL2: UpdIdL2[];
}

// PMS ID types
export interface PmsId {
  '@_v': string; // 12 digits
}

export interface PmsPackageId {
  '@_v': string; // 1-12 digits
}

// Name types
export interface MedProdName {
  '@_v': string; // 1-100 chars
}

export interface HistoricalMedProdName {
  '@_v': string; // 1-100 chars
  '@_vtodate'?: string; // date
}

export interface Names {
  medprodname: MedProdName;
  medprodnamelegal: MedProdName;
  historicalmedprodname?: HistoricalMedProdName[];
  historicalmedprodnamelegal?: HistoricalMedProdName[];
}

// Strength and substance description
export interface StrengthText {
  v?: string; // 1-200 chars
}

export interface SubstanceDescriptionLx extends LexiconReference {
  '@_lexicon': 'substance-description-lx';
}

// Dosage units
export interface DosageUnitLx extends LexiconReference {
  '@_lexicon': 'dosage-unit-lx';
  '@_isprimary'?: 'Y';
}

export interface DosageUnits {
  'dosage-unit-lx': DosageUnitLx[];
}

// Pharmaceutical form
export interface PharmaceuticalFormLx extends LexiconReference {
  '@_lexicon': 'pharmaceutical-form-lx';
}

// Route of administration
export interface RouteOfAdministrationLx extends LexiconReference {
  '@_lexicon': 'route-of-administration-lx';
}

export interface RouteOfAdministrations {
  'route-of-administration-lx': RouteOfAdministrationLx[];
}

// Organization
export interface OrganizationLx {
  '@_v': string; // 6-18 chars
}

export interface OrganizationRoleLx extends LexiconReference {
  '@_lexicon': 'organization-role-lx';
}

export interface Organization {
  'organization-lx': OrganizationLx;
  'organization-role-lx': OrganizationRoleLx;
}

export interface Organizations {
  organization: Organization[];
}

// Parallel import
export interface RefProdForApproval {
  '#text'?: string; // NplIdType
}

export interface OtherRefProdForProductInformation {
  '@_id': string; // NplIdType
  '@_from-date': string; // date
}

export interface HasOwnProductInformation extends LexiconReference {
  '@_v': string;
  '@_lexicon': 'yesno-lx';
}

export interface Parimporiginalid {
  '#text'?: string; // NplIdType (deprecated)
}

export interface ExportedFromLx extends LexiconReference {
  '@_lexicon': 'country-lx';
}

export interface ParallelImportDeviation {
  '@_v': string; // 1-500 chars
}

export interface ParallelImport {
  'refprod-for-approval'?: RefProdForApproval;
  'other-refprod-for-product-information'?: OtherRefProdForProductInformation;
  'has-own-product-information'?: HasOwnProductInformation;
  parimporiginalid: Parimporiginalid;
  'exported-from-lx': ExportedFromLx;
  'parallel-import-deviation'?: ParallelImportDeviation;
}

// Special permission info
export interface SpecialPermissionNcaApprovalCountry extends LexiconReference {
  '@_lexicon': 'country-lx';
}

export interface SpecialPermissionIdNumber {
  '@_v': string; // 1-20 chars
}

export interface SpecialPermissionInfo {
  'special-permission-nca-approval-country'?: SpecialPermissionNcaApprovalCountry;
  'special-permission-idnumber'?: SpecialPermissionIdNumber;
}

// Dates
export type ApprovalDate = string; // date
export type WithdrawalDate = string; // date
export type PackWithdrawalDate = string; // date

// Product class and prescription
export interface ProductClassLx extends LexiconReference {
  '@_lexicon': 'productclass-lx';
}

export interface PrescriptionLx extends LexiconReference {
  '@_lexicon': 'prescription-lx';
}

// Classifications
export interface AtcCodeLx {
  '@_v': string; // 1-8 chars
}

export interface ControlledMedicinalProductLx extends LexiconReference {
  '@_lexicon': 'yesno-lx';
}

export interface DispensingRestrictionLx extends LexiconReference {
  '@_lexicon': 'dispensing-restriction-lx';
}

export interface RepeatPrescriptionLx extends LexiconReference {
  '@_lexicon': 'repeat-prescription-lx';
}

export interface NarcoticClassLx extends LexiconReference {
  '@_lexicon': 'narcotic-classification-lx';
}

export interface Classifications {
  'atc-code-lx'?: AtcCodeLx;
  'controlled-medicinal-product-lx': ControlledMedicinalProductLx;
  'dispensing-restriction-lx'?: DispensingRestrictionLx;
  'repeat-prescription-lx'?: RepeatPrescriptionLx;
  'narcotic-class-lx': NarcoticClassLx;
}

// Authorisation procedure
export interface AuthorisationProcedureLx extends LexiconReference {
  '@_lexicon': 'authorisation-procedure-lx';
}

// Flags
export interface SalesStopped extends LexiconReference {
  '@_lexicon': 'yesno-lx';
}

export interface Dosdisp extends LexiconReference {
  '@_lexicon': 'yesno-lx';
}

export interface AdditionalMonitoring extends LexiconReference {
  '@_lexicon': 'yesno-lx';
}

export interface BiologicalMedprodPharmaceuticalLegislation extends LexiconReference {
  '@_lexicon': 'yesno-lx';
}

export interface SpecPermStockPrep extends LexiconReference {
  '@_lexicon': 'yesno-lx';
}

export interface Antimicrobial extends LexiconReference {
  '@_lexicon': 'yesno-lx';
}

export interface ReservedHum extends LexiconReference {
  '@_lexicon': 'yesno-lx';
}

export interface Flags {
  salesstopped?: SalesStopped;
  dosdisp?: Dosdisp;
  'additional-monitoring'?: AdditionalMonitoring;
  'biological-medprod-pharmaceutical-legislation'?: BiologicalMedprodPharmaceuticalLegislation;
  'spec-perm-stock-prep'?: SpecPermStockPrep;
  antimicrobial: Antimicrobial;
  'reserved-hum'?: ReservedHum;
}

// Composition and ingredients
export interface IngredientRoleLx extends LexiconReference {
  '@_lexicon': 'ingredient-role-lx';
}

export interface Quantity {
  '@_v'?: number; // decimal, 12 digits, 3 fraction digits
  '@_vmax'?: number; // decimal, 12 digits, 3 fraction digits
}

export interface QuantityUnitLx extends LexiconReference {
  '@_lexicon': 'quantity-unit-lx';
}

export interface QuantityUnitAltLx extends LexiconReference {
  '@_lexicon': 'quantity-unit-alt-lx';
}

export interface SubstanceLx {
  '@_v': string; // 18 chars (SeNSLid)
}

export interface Ingredient {
  '@_id': IngredientIdType;
  '@_related-to-id'?: IngredientIdType;
  '@_presentation-substance-name'?: 'Y';
  '@_substance-for-reference-strength'?: 'Y';
  'ingredient-role-lx': IngredientRoleLx;
  quantity?: Quantity;
  'quantity-unit-lx'?: QuantityUnitLx;
  'quantity-unit-alt-lx'?: QuantityUnitAltLx;
  'substance-lx': SubstanceLx;
}

export interface Composition {
  ingredient: Ingredient[];
}

export interface CompRefQuantityLx extends LexiconReference {
  '@_lexicon': 'comp-ref-quantity-lx';
}

export interface Description {
  v?: string; // 1-40 chars
}

export interface PharmaceuticalProduct {
  '@_id': PharmaceuticalProductIdType;
  description?: Description;
  composition?: Composition;
  'comp-ref-quantity-lx'?: CompRefQuantityLx;
  'pharmaceutical-form-lx'?: PharmaceuticalFormLx;
  'route-of-administrations'?: RouteOfAdministrations;
}

export interface PharmaceuticalProducts {
  'pharmaceutical-product': PharmaceuticalProduct[];
}

// Interchangeability
export interface InterchangeStrengthGroup {
  '@_id': string; // 1-5 chars
  '@_start-date': string; // date
  '@_stop-date'?: string; // date
  '@_lexicon': 'interchange-strength-group';
}

export interface Interchangeability {
  'interchange-strength-group': InterchangeStrengthGroup[];
}

// Withdrawal periods
export interface WithdrawalTissueLx extends LexiconReference {
  '@_lexicon': 'withdrawal-tissue-lx';
}

export interface WithdrawalPeriod {
  '@_v': number; // unsignedInt, 10 digits
}

export interface WithdrawalPeriodUnitLx extends LexiconReference {
  '@_lexicon': 'withdrawal-period-unit-lx';
}

export interface SpeciesOfAnimalLx extends LexiconReference {
  '@_lexicon': 'species-of-animal-lx';
}

export interface SpeciesOfAnimals {
  'species-of-animal-lx': SpeciesOfAnimalLx[];
}

export interface WithdrawalPeriodItem {
  '@_comment'?: string; // 1-4000 chars
  'withdrawal-tissue-lx': WithdrawalTissueLx;
  'withdrawal-period': WithdrawalPeriod;
  'withdrawal-period-unit-lx': WithdrawalPeriodUnitLx;
  'species-of-animals': SpeciesOfAnimals;
}

export interface WithdrawalPeriods {
  '@_comment'?: string; // 1-4000 chars
  'withdrawal-period': WithdrawalPeriodItem[];
}

// Dosdisp life
export interface DosdispLife {
  '@_v': number; // unsignedInt, 2 digits
}

// Packages
export interface PackText {
  v: string; // 1-255 chars
}

export interface PackEumano {
  '#text'?: string; // 15-16 chars, pattern: EU/[1-2]/[0-9]{2}/[0-9]{3,4}/[0-9]{3}
}

export interface ParaDistOrganization {
  'organization-lx': OrganizationLx;
}

export interface Otc extends LexiconReference {
  '@_lexicon': 'yesno-lx';
}

export interface SalesRestrictionLx extends LexiconReference {
  '@_lexicon': 'sales-restriction-lx';
}

export interface Restrictions {
  'sales-restriction-lx': SalesRestrictionLx[];
}

export interface Prescription {
  otc: Otc;
  restrictions?: Restrictions;
}

export interface SafetyFeatures extends LexiconReference {
  '@_lexicon': 'yesno-lx';
}

export interface PrescriberLx extends LexiconReference {
  '@_lexicon': 'prescriber-lx';
}

export interface Prescribers {
  'prescriber-lx': PrescriberLx[];
}

export interface ShelfLifeUnitLx extends LexiconReference {
  '@_lexicon': 'shelf-life-unit-lx';
}

export interface StorageTempLx extends LexiconReference {
  '@_lexicon': 'storage-temp-lx';
}

export interface ShelfLife {
  '@_v': number; // unsignedInt, 10 digits
  'shelf-life-unit-lx': ShelfLifeUnitLx;
  'storage-temp-lx': StorageTempLx;
}

export interface PackConditionLx extends LexiconReference {
  '@_id': string; // 18 chars
  '@_pharmaceutical-product-id': string; // 18 chars
  '@_lexicon': 'pack-condition-lx';
  'shelf-life': ShelfLife[];
}

export interface Storage {
  'pack-condition-lx': PackConditionLx[];
}

export interface Package {
  nplpackid: NplPackIdType;
  'pack-eumano'?: PackEumano;
  pmspackageid?: PmsPackageId;
  updidL3?: UpdIdL3;
  'pack-text': PackText;
  'para-dist-organization'?: ParaDistOrganization;
  'pack-withdrawaldate'?: PackWithdrawalDate;
  prescription: Prescription;
  'safety-features'?: SafetyFeatures;
  prescribers?: Prescribers;
  storage?: Storage;
}

export interface Packages {
  package: Package[];
}

// Main Medical Product type
export interface MedProd {
  nplid: NplIdType;
  approvalnumber?: ApprovalNumber;
  pmsid?: PmsId;
  updid?: UpdId;
  names: Names;
  'strength-text'?: StrengthText;
  'substance-description-lx'?: SubstanceDescriptionLx;
  'dosage-units'?: DosageUnits;
  'pharmaceutical-form-lx': PharmaceuticalFormLx;
  'route-of-administrations'?: RouteOfAdministrations;
  organizations: Organizations;
  'parallel-import'?: ParallelImport;
  'special-permission-info'?: SpecialPermissionInfo;
  approvaldate?: ApprovalDate;
  withdrawaldate?: WithdrawalDate;
  'productclass-lx': ProductClassLx;
  'prescription-lx': PrescriptionLx;
  classifications: Classifications;
  'authorisation-procedure-lx'?: AuthorisationProcedureLx;
  flags?: Flags;
  'pharmaceutical-products': PharmaceuticalProducts;
  interchangeability?: Interchangeability;
  'withdrawal-periods'?: WithdrawalPeriods;
  'dosdisp-life'?: DosdispLife;
  packages: Packages;
}
