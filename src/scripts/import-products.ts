import { config } from 'dotenv';
import { resolve } from 'path';
config({ path: resolve(process.cwd(), '.env.local') });

import { getProductFiles, readProductFromDataSources } from '@/lib/xml-parser-products';
import { mergeProducts, createProductIndexes } from '@/lib/neo4j-products';
import { closeDriver } from '@/lib/neo4j';
import { logger } from '@/lib/logger';
import { MedProd } from '@/types/npl-product';

async function main() {
  const startTime = Date.now();
  try {
    logger.log('Starting import of product files...\n');
    
    await createProductIndexes();
    logger.log('');
    
    // Get all product files and limit to first 100 for testing
    const allFiles = getProductFiles();
    const filesToImport = allFiles.slice(0, 10000);
    
    logger.log(`Found ${allFiles.length} product files, importing first ${filesToImport.length}...\n`);
    
    logger.log('Reading product files...');
    const readStartTime = Date.now();
    
    // Process files with concurrency limit of 10
    const concurrencyLimit = 10;
    const products: MedProd[] = [];
    
    for (let i = 0; i < filesToImport.length; i += concurrencyLimit) {
      const batch = filesToImport.slice(i, i + concurrencyLimit);
      const batchPromises = batch.map(async (filename) => {
        try {
          return await readProductFromDataSources(filename);
        } catch (error) {
          logger.error(`Error reading ${filename}:`, error);
          throw error;
        }
      });
      
      const batchResults = await Promise.all(batchPromises);
      products.push(...batchResults);
    }
    
    const readDuration = Date.now() - readStartTime;
    
    logger.log(`Read ${products.length} products`);
    logger.log(`Reading took: ${readDuration}ms\n`);

    logger.log('Merging products into Neo4j...');
    const mergeStartTime = Date.now();
    await mergeProducts(products);
    const mergeDuration = Date.now() - mergeStartTime;
    const totalDuration = Date.now() - startTime;
    
    const mergeSeconds = (mergeDuration / 1000).toFixed(2);
    const totalSeconds = (totalDuration / 1000).toFixed(2);
    logger.log(`Successfully imported ${products.length} products! (${mergeSeconds}s / ${totalSeconds}s)\n`);
  } catch (error) {
    logger.error('Error importing products:', error);
    process.exit(1);
  } finally {
    await closeDriver();
  }
}

main();
