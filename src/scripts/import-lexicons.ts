import { config } from 'dotenv';
import { resolve } from 'path';
config({ path: resolve(process.cwd(), '.env.local') });

import { getLexiconFiles, readLexiconFromDataSources, parseXmlAndDetectRoot } from '@/lib/xml-parser/lexicon';
import { mergeLexicons } from '@/lib/neo4j/lexicon';
import { parseInterchangeFromFile } from '@/lib/xml-parser/interchange';
import {
  mergeInterchangeSubstanceGroups,
  mergeInterchangePharmformGroups,
  mergeInterchangeStrengthGroups,
} from '@/lib/neo4j/interchange';
import { parseOrganizationsFromFile } from '@/lib/xml-parser/organization';
import { mergeOrganizations } from '@/lib/neo4j/organization';
import { createCodeSystemIndexes, createInterchangeIndexes, createOrganizationIndexes } from '@/lib/neo4j/indexes';
import { closeDriver } from '@/lib/neo4j';
import { logger } from '@/config/logger';
import { CommonLexicon } from '@/types/xsd';
import { join } from 'path';

async function main() {
  const startTime = Date.now();
  try {
    logger.log('Starting import of lexicon files...\n');
    
    // Create CodeSystem indexes (lexicons use CodeSystem/Concept/Designation labels)
    await createCodeSystemIndexes();
    logger.log('');
    
    // Get all lexicon files
    const files = getLexiconFiles();
    
    logger.log(`Found ${files.length} lexicon files\n`);
    
    logger.log('Reading and processing files...');
    const readStartTime = Date.now();
    const lexicons: Array<CommonLexicon> = [];
    const interchangeSubstanceGroups: any[] = [];
    const interchangePharmformGroups: any[] = [];
    const interchangeStrengthGroups: any[] = [];
    const organizations: any[] = [];
    const skippedFiles: string[] = [];
    
    for (const filename of files) {
      try {
        const filePath = join(process.cwd(), 'data_sources', '2026-01-18_Total_NPL', 'Lexicondata', filename);
        const { rootType, parsed } = parseXmlAndDetectRoot(filePath);
        
        switch (rootType) {
          case 'commonLexicon':
            const lexicon = parsed.commonLexicon || parsed;
            lexicons.push(lexicon as CommonLexicon);
            break;
          case 'interchange-substance-groups':
            const substanceData = parseInterchangeFromFile(filePath, rootType);
            if (substanceData) {
              interchangeSubstanceGroups.push(substanceData);
            }
            break;
          case 'interchange-pharmform-groups':
            const pharmformData = parseInterchangeFromFile(filePath, rootType);
            if (pharmformData) {
              interchangePharmformGroups.push(pharmformData);
            }
            break;
          case 'interchange-strength-groups':
            const strengthData = parseInterchangeFromFile(filePath, rootType);
            if (strengthData) {
              interchangeStrengthGroups.push(strengthData);
            }
            break;
          case 'organizations':
            const orgData = parseOrganizationsFromFile(filePath);
            organizations.push(orgData);
            break;
          default:
            skippedFiles.push(filename);
            break;
        }
      } catch (error) {
        logger.error(`Error reading ${filename}:`, error);
        throw error;
      }
    }
    const readDuration = Date.now() - readStartTime;
    
    if (skippedFiles.length > 0) {
      logger.log(`\nSkipped ${skippedFiles.length} file(s) (unknown root element):`);
      skippedFiles.forEach(filename => logger.log(`  - ${filename}`));
      logger.log('');
    }
    
    logger.log(`Read ${lexicons.length} lexicons`);
    logger.log(`Read ${interchangeSubstanceGroups.length} interchange substance group file(s)`);
    logger.log(`Read ${interchangePharmformGroups.length} interchange pharmform group file(s)`);
    logger.log(`Read ${interchangeStrengthGroups.length} interchange strength group file(s)`);
    logger.log(`Read ${organizations.length} organization file(s)`);
    logger.log(`Reading took: ${readDuration}ms\n`);

    // Import lexicons first
    if (lexicons.length > 0) {
      logger.log('Merging lexicons into Neo4j...');
      const mergeStartTime = Date.now();
      await mergeLexicons(lexicons);
      const mergeDuration = Date.now() - mergeStartTime;
      const mergeSeconds = (mergeDuration / 1000).toFixed(2);
      logger.log(`Successfully imported ${lexicons.length} lexicons! (${mergeSeconds}s)\n`);
    }
    
    // Import interchange groups in order: substance -> pharmform -> strength
    if (interchangeSubstanceGroups.length > 0 || interchangePharmformGroups.length > 0 || interchangeStrengthGroups.length > 0) {
      logger.log('=== Importing interchange groups ===');
      await createInterchangeIndexes();
      logger.log('');
      
      // Import substance groups first
      for (const substanceData of interchangeSubstanceGroups) {
        const substanceCount = Array.isArray(substanceData['interchange-substance-group'])
          ? substanceData['interchange-substance-group'].length
          : 1;
        logger.log(`Importing ${substanceCount} substance groups...`);
        await mergeInterchangeSubstanceGroups(substanceData);
        logger.log(`Successfully imported ${substanceCount} substance groups\n`);
      }
      
      // Then pharmform groups
      for (const pharmformData of interchangePharmformGroups) {
        const pharmformCount = Array.isArray(pharmformData['interchange-pharmform-group'])
          ? pharmformData['interchange-pharmform-group'].length
          : 1;
        logger.log(`Importing ${pharmformCount} pharmform groups...`);
        await mergeInterchangePharmformGroups(pharmformData);
        logger.log(`Successfully imported ${pharmformCount} pharmform groups\n`);
      }
      
      // Finally strength groups
      for (const strengthData of interchangeStrengthGroups) {
        const strengthCount = Array.isArray(strengthData['interchange-strength-group'])
          ? strengthData['interchange-strength-group'].length
          : 1;
        logger.log(`Importing ${strengthCount} strength groups...`);
        await mergeInterchangeStrengthGroups(strengthData);
        logger.log(`Successfully imported ${strengthCount} strength groups\n`);
      }
    }
    
    // Import organizations
    if (organizations.length > 0) {
      logger.log('=== Importing organizations ===');
      await createOrganizationIndexes();
      logger.log('');
      
      for (const orgData of organizations) {
        const orgCount = Array.isArray(orgData.organization)
          ? orgData.organization.length
          : 1;
        logger.log(`Importing ${orgCount} organizations...`);
        await mergeOrganizations(orgData);
        logger.log(`Successfully imported ${orgCount} organizations\n`);
      }
    }
    
    const finalTotalDuration = Date.now() - startTime;
    const finalTotalSeconds = (finalTotalDuration / 1000).toFixed(2);
    logger.log(`=== Total import time: ${finalTotalSeconds}s ===`);
  } catch (error) {
    logger.error('Error importing lexicons:', error);
    process.exit(1);
  } finally {
    await closeDriver();
  }
}

main();
