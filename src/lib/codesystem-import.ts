/**
 * Utilities for importing code systems from the codesystems directory
 */

import { readdirSync } from 'fs';
import { join } from 'path';
import { readCodeSystemFromDataSources, parseCodeSystemXml } from './xml-parser';
import { mergeCodeSystem } from './neo4j-codesystem';
import { CodeSystemType } from '@/types/sensl-codesystem';

/**
 * Get all XML files in the codesystems directory
 */
export function getCodeSystemFiles(): string[] {
  const codesystemsPath = join(process.cwd(), 'data_sources', 'sensl-v2.0', 'codesystems');
  const files = readdirSync(codesystemsPath);
  return files.filter(file => file.endsWith('.xml'));
}

/**
 * Import a single code system file
 * @returns The time taken in milliseconds
 */
export async function importCodeSystemFile(filename: string, startTime: number = Date.now()): Promise<number> {
  const fileStartTime = Date.now();
  console.log(`Importing ${filename}...`);
  const codeSystem = readCodeSystemFromDataSources(filename);
  console.log(`  Found code system: ${codeSystem.name}`);
  console.log(`  Number of concepts: ${codeSystem.concepts.concept.length}`);
  await mergeCodeSystem(codeSystem);
  const fileEndTime = Date.now();
  const fileDuration = fileEndTime - fileStartTime;
  const totalDuration = fileEndTime - startTime;
  console.log(`  Successfully imported ${filename} (${fileDuration}ms / ${totalDuration}ms)`);
  return fileDuration;
}

/**
 * Import all code system files from the codesystems directory
 */
export async function importAllCodeSystems(): Promise<void> {
  const startTime = Date.now();
  const files = getCodeSystemFiles();
  console.log(`Found ${files.length} code system files to import:`);
  files.forEach(file => console.log(`  - ${file}`));
  console.log('');

  for (const file of files) {
    try {
      await importCodeSystemFile(file, startTime);
    } catch (error) {
      console.error(`  Error importing ${file}:`, error);
      throw error;
    }
  }

  const totalDuration = Date.now() - startTime;
  console.log(`\nTotal time: ${totalDuration}ms`);
}
