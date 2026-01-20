/**
 * Neo4j functions for merging NPL organizations
 */

import { getSession } from './index';
import { NplOrganizations } from '@/types/xsd';
import { logger } from '@/config/logger';
import { getBatchSize } from '@/config/batch-config';

/**
 * Merge organizations into Neo4j
 * Note: Indexes should be created before calling this function using createOrganizationIndexes()
 * Flattens organization elements into single nodes with all attributes and address fields as properties
 */
export async function mergeOrganizations(data: NplOrganizations): Promise<void> {
  const session = await getSession();
  const batchSize = getBatchSize();
  
  try {
    const organizations = Array.isArray(data.organization)
      ? data.organization
      : [data.organization];
    
    for (let i = 0; i < organizations.length; i += batchSize) {
      const batch = organizations.slice(i, i + batchSize);
      const orgData = batch.map(org => {
        // Extract all attributes from organization element
        const props: any = {
          id: org['@_id'],
          name: org.orgname,
        };
        
        // Add optional vat-no attribute
        if (org['@_vat-no']) {
          props.vatNo = org['@_vat-no'];
        }
        
        // Add optional orgunitname
        if (org.orgunitname) {
          props.orgunitname = org.orgunitname;
        }
        
        // Unwrap orgaddress and add each child as a property
        if (org.orgaddress) {
          if (org.orgaddress.addr1) {
            props.addr1 = org.orgaddress.addr1;
          }
          if (org.orgaddress.addr2) {
            props.addr2 = org.orgaddress.addr2;
          }
          if (org.orgaddress.addr3) {
            props.addr3 = org.orgaddress.addr3;
          }
          if (org.orgaddress.addr4) {
            props.addr4 = org.orgaddress.addr4;
          }
          if (org.orgaddress.country) {
            props.country = org.orgaddress.country;
          }
        }
        
        return props;
      });
      
      // Build SET clause dynamically based on available properties
      await session.run(
        `UNWIND $organizations AS orgData
         MERGE (org:Organization {id: orgData.id})
         SET org.name = orgData.name,
             org.updatedAt = datetime()
         WITH org, orgData
         SET org.vatNo = COALESCE(orgData.vatNo, org.vatNo),
             org.orgunitname = COALESCE(orgData.orgunitname, org.orgunitname),
             org.addr1 = COALESCE(orgData.addr1, org.addr1),
             org.addr2 = COALESCE(orgData.addr2, org.addr2),
             org.addr3 = COALESCE(orgData.addr3, org.addr3),
             org.addr4 = COALESCE(orgData.addr4, org.addr4),
             org.country = COALESCE(orgData.country, org.country)`,
        { organizations: orgData }
      );
      
      const processed = Math.min(i + batchSize, organizations.length);
      logger.log(`  Processed ${processed}/${organizations.length} organizations...`);
    }
    
    // Create relationships to country-lx concepts (lexicons are now CodeSystems with Concepts)
    logger.log('Creating relationships to country-lx concepts...');
    const relationshipResult = await session.run(
      `MATCH (org:Organization)
       WHERE org.country IS NOT NULL
       MATCH (concept:Concept {code: org.country, codeSystem: 'country-lx'})
       MERGE (org)-[:HAS_COUNTRY]->(concept)
       RETURN count(*) as created`
    );
    const relationshipCount = relationshipResult.records[0]?.get('created')?.toNumber() || 0;
    logger.log(`  Created ${relationshipCount} country relationships`);
  } finally {
    await session.close();
  }
}

/**
 * Delete all organization nodes
 */
export async function deleteAllOrganizations(): Promise<void> {
  const session = await getSession();
  try {
    logger.log('Deleting all organizations...');
    
    await session.run('MATCH (o:Organization) DETACH DELETE o');
    
    logger.log('All organizations deleted successfully');
  } finally {
    await session.close();
  }
}
