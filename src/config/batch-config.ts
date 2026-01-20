/**
 * Batch configuration utility
 * Reads batch size from environment variable, defaults to 1000
 */

export function getBatchSize(): number {
  const envBatchSize = process.env.NEO4J_BATCH_SIZE;
  if (envBatchSize) {
    const parsed = parseInt(envBatchSize, 10);
    if (!isNaN(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return 1000; // Default batch size
}

export function getFileImportLimit(): number | null {
  const envFileImportLimit = process.env.FILE_IMPORT_LIMIT;
  if (envFileImportLimit) {
    const parsed = parseInt(envFileImportLimit, 10);
    if (!isNaN(parsed) && parsed > 0) {
      return parsed;
    } else {
      return null;
    }
  }
  return null; // Default file import limit
}

export function getConcurrencyLimit(): number {
  const envConcurrencyLimit = process.env.CONCURRENCY_LIMIT;
  if (envConcurrencyLimit) {
    const parsed = parseInt(envConcurrencyLimit, 10);
    if (!isNaN(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return 10; // Default concurrency limit
}