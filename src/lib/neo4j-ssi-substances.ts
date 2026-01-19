/**
 * Neo4j functions for merging SSI substances
 */

import { getSession } from './neo4j';
import { Substance, NameType, CodeType, VersionType } from '@/types/sensl-ssi';

/**
 * Merge SSI substances into Neo4j
 * Creates or updates:
 * - SSISubstance nodes with substanceId and properties
 * - SubstanceName nodes for each name
 * - SubstanceCode nodes for each code
 * - Version nodes for each version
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
      const batch = substances.slice(i, i + batchSize);
      await mergeSSISubstancesBatch(session, batch);
      
      if ((i + batchSize) % 1000 === 0 || i + batchSize >= substances.length) {
        const processed = Math.min(i + batchSize, substances.length);
        console.log(`  Processed ${processed}/${substances.length} substances...`);
      }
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
  substances: Substance[]
): Promise<void> {
  // Helper to get substance identifier
  const getSubstanceIdentifier = (substance: Substance): string => {
    const common = substance.common;
    // Use substanceId if available
    if (common.substanceId) {
      return common.substanceId;
    }
    // Look for SeNSLid code (codeSystemCv with termId "SENSLIDSENSL" or value containing "Swedish National Drug Substance Registry ID")
    if (common.substanceCodes?.substanceCode) {
      const senslIdCode = common.substanceCodes.substanceCode.find(
        code => code.codeSystemCv.termId === 'SENSLIDSENSL' ||
                code.codeSystemCv.value?.includes('Swedish National Drug Substance Registry ID')
      );
      if (senslIdCode) {
        return String(senslIdCode.code);
      }
      // Fallback to first code
      if (common.substanceCodes.substanceCode[0]) {
        return String(common.substanceCodes.substanceCode[0].code);
      }
    }
    // Fallback to first name
    if (common.substanceNames.substanceName?.[0]?.substanceName) {
      return common.substanceNames.substanceName[0].substanceName;
    }
    // Last resort: generate temporary ID
    return `temp-${Math.random().toString(36).substr(2, 9)}`;
  };

  // Prepare substance data
  const substanceData = substances.map(substance => {
    const common = substance.common;
    const substanceId = getSubstanceIdentifier(substance);

    return {
      substanceId: substanceId,
      substanceClassificationCv: common.substanceClassificationCv?.value || null,
      substanceClassificationTermId: common.substanceClassificationCv?.termId || null,
      names: common.substanceNames.substanceName,
      codes: common.substanceCodes?.substanceCode || [],
      versions: common.versions.version,
      referenceComment: common.referenceInformation?.comment || null,
    };
  });

  // Batch merge substances
  await session.run(
    `UNWIND $substances AS substanceData
     MERGE (substance:SSISubstance {substanceId: substanceData.substanceId})
     SET substance.substanceClassificationCv = substanceData.substanceClassificationCv,
         substance.substanceClassificationTermId = substanceData.substanceClassificationTermId,
         substance.referenceComment = substanceData.referenceComment,
         substance.updatedAt = datetime()`,
    {
      substances: substanceData,
    }
  );

  // Batch merge substance names
  const nameData: Array<{
    substanceId: string;
    name: string;
    nameTypeCv: string;
    nameTypeTermId: string | null;
    languageCv: string;
  }> = [];

  for (const substance of substances) {
    const common = substance.common;
    const substanceId = getSubstanceIdentifier(substance);

    for (const name of common.substanceNames.substanceName) {
      nameData.push({
        substanceId: substanceId,
        name: name.substanceName,
        nameTypeCv: name.substanceNameTypeCv.value,
        nameTypeTermId: name.substanceNameTypeCv.termId || null,
        languageCv: name.languageCv,
      });
    }
  }

  if (nameData.length > 0) {
    await session.run(
      `UNWIND $names AS nameData
       MATCH (substance:SSISubstance {substanceId: nameData.substanceId})
       MERGE (name:SubstanceName {
         substanceId: nameData.substanceId,
         name: nameData.name,
         nameTypeCv: nameData.nameTypeCv,
         languageCv: nameData.languageCv
       })
       SET name.nameTypeTermId = nameData.nameTypeTermId,
           name.updatedAt = datetime()
       MERGE (substance)-[:HAS_NAME]->(name)`,
      {
        names: nameData,
      }
    );
  }

  // Batch merge substance codes
  const codeData: Array<{
    substanceId: string;
    code: string;
    codeSystemCv: string;
    codeSystemTermId: string | null;
    codeSystemStatusCv: string;
    codeSystemStatusTermId: string | null;
  }> = [];

  for (const substance of substances) {
    const common = substance.common;
    const substanceId = getSubstanceIdentifier(substance);

    if (common.substanceCodes?.substanceCode) {
      for (const code of common.substanceCodes.substanceCode) {
        codeData.push({
          substanceId: substanceId,
          code: String(code.code),
          codeSystemCv: code.codeSystemCv.value,
          codeSystemTermId: code.codeSystemCv.termId || null,
          codeSystemStatusCv: code.codeSystemStatusCv.value,
          codeSystemStatusTermId: code.codeSystemStatusCv.termId || null,
        });
      }
    }
  }

  if (codeData.length > 0) {
    await session.run(
      `UNWIND $codes AS codeData
       MATCH (substance:SSISubstance {substanceId: codeData.substanceId})
       MERGE (code:SubstanceCode {
         substanceId: codeData.substanceId,
         code: codeData.code,
         codeSystemCv: codeData.codeSystemCv
       })
       SET code.codeSystemTermId = codeData.codeSystemTermId,
           code.codeSystemStatusCv = codeData.codeSystemStatusCv,
           code.codeSystemStatusTermId = codeData.codeSystemStatusTermId,
           code.updatedAt = datetime()
       MERGE (substance)-[:HAS_CODE]->(code)`,
      {
        codes: codeData,
      }
    );
  }

  // Batch merge versions
  const versionData: Array<{
    substanceId: string;
    effectiveDate: string;
  }> = [];

  for (const substance of substances) {
    const common = substance.common;
    const substanceId = getSubstanceIdentifier(substance);

    for (const version of common.versions.version) {
      versionData.push({
        substanceId: substanceId,
        effectiveDate: version.effectiveDate,
      });
    }
  }

  if (versionData.length > 0) {
    await session.run(
      `UNWIND $versions AS versionData
       MATCH (substance:SSISubstance {substanceId: versionData.substanceId})
       MERGE (version:SubstanceVersion {
         substanceId: versionData.substanceId,
         effectiveDate: versionData.effectiveDate
       })
       SET version.updatedAt = datetime()
       MERGE (substance)-[:HAS_VERSION]->(version)`,
      {
        versions: versionData,
      }
    );
  }
}

/**
 * Create indexes for SSI substance nodes
 */
export async function createSSISubstanceIndexes(): Promise<void> {
  const session = await getSession();
  
  try {
    console.log('Creating SSI substance indexes...');
    
    // Index for SSISubstance nodes (by substanceId)
    await session.run(
      `CREATE INDEX ssi_substance_id IF NOT EXISTS
       FOR (s:SSISubstance)
       ON (s.substanceId)`
    );
    
    // Composite index for SubstanceName nodes
    await session.run(
      `CREATE INDEX substance_name_composite IF NOT EXISTS
       FOR (sn:SubstanceName)
       ON (sn.substanceId, sn.name, sn.nameTypeCv, sn.languageCv)`
    );
    
    // Composite index for SubstanceCode nodes
    await session.run(
      `CREATE INDEX substance_code_composite IF NOT EXISTS
       FOR (sc:SubstanceCode)
       ON (sc.substanceId, sc.code, sc.codeSystemCv)`
    );
    
    // Index for SubstanceVersion nodes
    await session.run(
      `CREATE INDEX substance_version_composite IF NOT EXISTS
       FOR (sv:SubstanceVersion)
       ON (sv.substanceId, sv.effectiveDate)`
    );
    
    console.log('SSI substance indexes created successfully');
  } finally {
    await session.close();
  }
}

/**
 * Delete all SSI substance data imported from SEnsl_ssi.xml
 * This includes SSISubstance nodes, SubstanceName, SubstanceCode, SubstanceVersion nodes, and their relationships
 */
export async function deleteSSISubstances(): Promise<void> {
  const session = await getSession();
  
  try {
    console.log('Deleting SSI substance data...');
    
    // Delete SubstanceVersion nodes and their relationships
    const versionResult = await session.run(
      `MATCH (sv:SubstanceVersion)
       DETACH DELETE sv
       RETURN count(sv) as deletedVersions`
    );
    const deletedVersions = versionResult.records[0]?.get('deletedVersions') || 0;
    console.log(`  Deleted ${deletedVersions} SubstanceVersion nodes`);
    
    // Delete SubstanceCode nodes and their relationships
    const codeResult = await session.run(
      `MATCH (sc:SubstanceCode)
       DETACH DELETE sc
       RETURN count(sc) as deletedCodes`
    );
    const deletedCodes = codeResult.records[0]?.get('deletedCodes') || 0;
    console.log(`  Deleted ${deletedCodes} SubstanceCode nodes`);
    
    // Delete SubstanceName nodes and their relationships
    const nameResult = await session.run(
      `MATCH (sn:SubstanceName)
       DETACH DELETE sn
       RETURN count(sn) as deletedNames`
    );
    const deletedNames = nameResult.records[0]?.get('deletedNames') || 0;
    console.log(`  Deleted ${deletedNames} SubstanceName nodes`);
    
    // Delete SSISubstance nodes and their relationships
    const substanceResult = await session.run(
      `MATCH (s:SSISubstance)
       DETACH DELETE s
       RETURN count(s) as deletedSubstances`
    );
    const deletedSubstances = substanceResult.records[0]?.get('deletedSubstances') || 0;
    console.log(`  Deleted ${deletedSubstances} SSISubstance nodes`);
    
    console.log('Successfully deleted all SSI substance data');
  } finally {
    await session.close();
  }
}
