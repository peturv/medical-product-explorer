/**
 * Barrel export for all XSD-related TypeScript interfaces
 * Uses type aliases to disambiguate naming conflicts
 */

// Envelope (no conflicts)
export type { Envelope } from './envelope';

// SEnsl Code System types (no conflicts)
export type {
  TextType,
  DesignationType,
  DesignationsType,
  ConceptType,
  CodeSystemType,
  CodeSystemRoot,
  CodeSystem,
} from './sensl-codesystem';

// SEnsl Other types (no conflicts)
export type {
  YesNoType,
  LvidType,
  CodingType,
  RecommendedNameType,
  SubstanceSubstanceRelationType,
  NSLSubstanceType,
  SEnslOtherEnvelope,
} from './sensl-other';

// SEnsl SSI types (no conflicts)
export type {
  CvType,
  ReferenceSourceType,
  OfficialNameType,
  NameType,
  CodeType,
  VersionType,
  SubstanceClassificationSubType,
  SubstanceClassificationType,
  ReferenceInformationType,
  SubstanceCommon,
  Substance,
  SEnslSsiEnvelope,
} from './sensl-ssi';

// NPL Lexicon types (no conflicts)
export type {
  CommonHeader,
  MpaId,
  TermName,
  ShortName,
  Status,
  CommonTerm,
  CommonLexicon,
} from './npl-lexicon';

// NPL Interchange types (no conflicts - using original names)
export type {
  InterchangeSubstanceGroup,
  InterchangeSubstanceGroups,
  InterchangePharmformGroup,
  InterchangePharmformGroups,
  InterchangeStrengthGroup,
  InterchangeStrengthGroups,
} from './npl-interchange';

// NPL Organization types (no conflicts - using original names)
export type {
  Organization as NplOrganization,
  Organizations as NplOrganizations,
} from './npl-organization';

// NPL Product types (with aliases for conflicts)
export type {
  LexiconReference,
  NplIdType,
  NplPackIdType,
  IngredientIdType,
  PharmaceuticalProductIdType,
  ApprovalNumber,
  UpdIdL1,
  UpdIdL2,
  UpdIdL3,
  UpdId,
  PmsId,
  PmsPackageId,
  MedProdName,
  HistoricalMedProdName,
  Names,
  StrengthText,
  SubstanceDescriptionLx,
  DosageUnitLx,
  DosageUnits,
  PharmaceuticalFormLx,
  RouteOfAdministrationLx,
  RouteOfAdministrations,
  OrganizationLx,
  OrganizationRoleLx,
  Organization as ProductOrganization,
  Organizations as ProductOrganizations,
  RefProdForApproval,
  OtherRefProdForProductInformation,
  HasOwnProductInformation,
  Parimporiginalid,
  ExportedFromLx,
  ParallelImportDeviation,
  ParallelImport,
  SpecialPermissionNcaApprovalCountry,
  SpecialPermissionIdNumber,
  SpecialPermissionInfo,
  ApprovalDate,
  WithdrawalDate,
  PackWithdrawalDate,
  ProductClassLx,
  PrescriptionLx,
  AtcCodeLx,
  ControlledMedicinalProductLx,
  DispensingRestrictionLx,
  RepeatPrescriptionLx,
  NarcoticClassLx,
  Classifications,
  AuthorisationProcedureLx,
  SalesStopped,
  Dosdisp,
  AdditionalMonitoring,
  BiologicalMedprodPharmaceuticalLegislation,
  SpecPermStockPrep,
  Antimicrobial,
  ReservedHum,
  Flags,
  IngredientRoleLx,
  Quantity,
  QuantityUnitLx,
  QuantityUnitAltLx,
  SubstanceLx,
  Ingredient,
  Composition,
  CompRefQuantityLx,
  Description,
  PharmaceuticalProduct,
  PharmaceuticalProducts,
  InterchangeStrengthGroup as InterchangeStrengthGroupRef,
  Interchangeability,
  WithdrawalTissueLx,
  WithdrawalPeriod,
  WithdrawalPeriodUnitLx,
  SpeciesOfAnimalLx,
  SpeciesOfAnimals,
  WithdrawalPeriodItem,
  WithdrawalPeriods,
  DosdispLife,
  PackText,
  PackEumano,
  ParaDistOrganization,
  Otc,
  SalesRestrictionLx,
  Restrictions,
  Prescription,
  SafetyFeatures,
  PrescriberLx,
  Prescribers,
  ShelfLifeUnitLx,
  StorageTempLx,
  ShelfLife,
  PackConditionLx,
  Storage,
  Package,
  Packages,
  MedProd,
} from './npl-product';
