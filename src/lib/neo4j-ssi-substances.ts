/**
 * Neo4j functions for merging SSI substances
 */

import { getSession } from './neo4j';
import { Substance } from '@/types/sensl-ssi';

interface RawSubstanceName {
  seNSLid: string;
  name: string;
  nameTypeTermId: string | null;
  nameType: string | null;
  languageCv: string;
  officialNameType: string | null;
  officialNameStatus: string | null;
}

interface SubstanceData {
  seNSLid: string;
//  substanceClassificationCv: string | null;
//  substanceClassificationTermId: string | null;
  codes: string[];
  effectiveDate: string | null;
  referenceComment: string | null;
  rawNames: RawSubstanceName[];
}

const getSeNSLid = (substance: Substance): string | null => {
  const common = substance.common;
  // Look for SeNSLid code (codeSystemCv with termId "SENSLIDSENSL" or value containing "Swedish National Drug Substance Registry ID")
  if (common.substanceCodes?.substanceCode) {
    const senslIdCode = common.substanceCodes.substanceCode.find(code => code.codeSystemCv.termId === 'SENSLIDSENSL');
    if (senslIdCode) {
      return String(senslIdCode.code);
    }
  }
  return null;
};


/**
 * Merge SSI substances into Neo4j
 * Creates or updates:
 * - Substance nodes with seNSLid and SSI-specific properties (merged with NSL data if exists)
 * - SubstanceName nodes for each name
 * - SubstanceCode nodes for each code
 * - Effective date stored as property on Substance
 * - Relationships between them
 * 
 * @param substances Array of SSI substances to merge
 * @param batchSize Number of substances to process in each batch (default: 1000)
 */
export async function mergeSSISubstances(substances: Substance[], batchSize: number = 1000): Promise<void> {
  const session = await getSession();
  
  try {
    // Process substances in batches
    for (let i = 0; i < substances.length; i += batchSize) {
      const batchStartTime = Date.now();
      const batch = substances.slice(i, i + batchSize);
      await mergeSSISubstancesBatch(session, batch, i);
      const batchDuration = Date.now() - batchStartTime;
      
      const processed = Math.min(i + batchSize, substances.length);
      const batchSeconds = (batchDuration / 1000).toFixed(2);
      console.log(`  Processed ${processed}/${substances.length} substances... (batch: ${batchSeconds}s)`);
    }
  } finally {
    await session.close();
  }
}

/**
 * Merge a batch of SSI substances into Neo4j
 */
async function mergeSSISubstancesBatch(
  session: any,
  substances: Substance[],
  batchStartIndex: number
): Promise<void> {
  // Helper to extract seNSLid from SSI substance
  
  const substanceData: SubstanceData[] = mapSubstancesData(substances);
  if (substanceData.length === 0) {
    return;
  }

  // Batch merge substances - use Substance node (not SSISubstance), merge with existing NSL data
  const substancesStart = Date.now();
  
  // Single unified query: merge substances, then unwind names and merge name nodes and relationships
  await session.run(
    `UNWIND $substances AS substanceData
     MERGE (substance:Substance {seNSLid: substanceData.seNSLid})
     SET substance.referenceComment = substanceData.referenceComment,
         substance.effectiveDate = substanceData.effectiveDate,
         substance.code = substanceData.codes,
         substance.updatedAt = datetime()
     WITH substance, substanceData
     UNWIND substanceData.rawNames AS nameData
     MERGE (substance)-[:HAS_NAME]->(name:SubstanceName {
         seNSLid: nameData.seNSLid,
         nameTypeTermId: nameData.nameTypeTermId,
         languageCv: nameData.languageCv
       })
     SET name.type = nameData.officialNameType,
         name.status = nameData.officialNameStatus,
         name.nameType = nameData.nameType,
         name.name = nameData.name,
         name.updatedAt = datetime()`,
    {
      substances: substanceData,
    }
  );

  const substancesDuration = ((Date.now() - substancesStart) / 1000).toFixed(2);
  const batchLabel = `${batchStartIndex + 1}-${batchStartIndex + substances.length}`;
  console.log(`    [batch ${batchLabel}] substances: ${substancesDuration}s`);

  // Codes are now stored as a list property on the Substance node, so no separate code processing needed
}

// Prepare substance data - only process substances with seNSLid
const mapSubstancesData = (substances: Substance[]): SubstanceData[] => 
  substances.map(mapSubstanceData)
    .filter((item): item is NonNullable<typeof item> => item !== null) as SubstanceData[];


const mapSubstanceData = (substance: Substance): SubstanceData | undefined => {
  const common = substance.common;
  const seNSLid = getSeNSLid(substance);
  
  if (!seNSLid) return; // Skip substances without seNSLid

  return {
    seNSLid: seNSLid,
//    substanceClassificationCv: common.substanceClassificationCv?.value || null,
//    substanceClassificationTermId: common.substanceClassificationCv?.termId || null,
    codes: mapSubstanceCodes(substance),
    effectiveDate: common.versions.version?.[0]?.effectiveDate || null,
    referenceComment: common.referenceInformation?.comment || null,
    rawNames: mapSubstanceNames(substance, seNSLid),
  } satisfies SubstanceData;
}

// Collect codes as a list formatted as "term-id#code"
const mapSubstanceCodes = (substance: Substance): string[] => 
  substance.common.substanceCodes?.substanceCode.map(code => {
    const termId = code.codeSystemCv.termId;
      if (termId) {
        return `${termId}#${String(code.code)}`;
      }
    })
    .filter((item): item is NonNullable<typeof item> => item !== null) as string[];

const mapSubstanceNames = (substance: Substance, seNSLid: string): RawSubstanceName[] => 
  substance.common.substanceNames.substanceName.map(name => {
    const officialName = name.officialNames?.officialName?.[0];
    
    return {
      seNSLid: seNSLid,
      name: name.substanceName,
      nameTypeTermId: name.substanceNameTypeCv.termId || null,
      nameType: name.substanceNameTypeCv.termId
        ? `lv-substnametypeiso#${name.substanceNameTypeCv.termId}`
        : null,
      languageCv: name.languageCv,
      officialNameType: officialName?.officialNameTypeCv?.termId ? `lv-sourceiso#${officialName.officialNameTypeCv.termId}` : null,
      officialNameStatus: officialName?.officialNameStatusCv?.termId ? `lv-codestatusiso#${officialName.officialNameStatusCv.termId}` : null,
    }
  })

/**
 * Delete all SSI substance data imported from SEnsl_ssi.xml
 * This includes SubstanceName, SubstanceCode nodes, and their relationships
 * Note: Substance nodes are shared with NSL, so we only delete SSI-specific nodes
 */
export async function deleteSSISubstances(): Promise<void> {
  const session = await getSession();
  
  try {
    console.log('Deleting SSI substance data...');
    
    // Cleanup legacy SubstanceVersion nodes (no longer created, but may exist from earlier imports)
    const versionResult = await session.run(
      `MATCH (sv:SubstanceVersion)
       DETACH DELETE sv
       RETURN count(sv) as deletedVersions`
    );
    const deletedVersions = versionResult.records[0]?.get('deletedVersions') || 0;
    if (deletedVersions > 0) {
      console.log(`  Deleted ${deletedVersions} legacy SubstanceVersion nodes`);
    }

    // Note: SubstanceCode nodes are no longer created - codes are stored as a list property on Substance
    // Cleanup any legacy SubstanceCode nodes that may exist from earlier imports
    const codeResult = await session.run(
      `MATCH (sc:SubstanceCode)
       DETACH DELETE sc
       RETURN count(sc) as deletedCodes`
    );
    const deletedCodes = codeResult.records[0]?.get('deletedCodes') || 0;
    if (deletedCodes > 0) {
      console.log(`  Deleted ${deletedCodes} legacy SubstanceCode nodes`);
    }
    
    // Delete SubstanceName nodes and their relationships
    const nameResult = await session.run(
      `MATCH (sn:SubstanceName)
       DETACH DELETE sn
       RETURN count(sn) as deletedNames`
    );
    const deletedNames = nameResult.records[0]?.get('deletedNames') || 0;
    console.log(`  Deleted ${deletedNames} SubstanceName nodes`);
    
    console.log('Successfully deleted all SSI substance data');
  } finally {
    await session.close();
  }
}
