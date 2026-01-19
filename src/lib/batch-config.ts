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
