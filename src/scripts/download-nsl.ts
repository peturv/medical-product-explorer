/**
 * Script to download and extract sensl-v2.0.zip from NSL
 * Run with: yarn download:nsl
 */

import { mkdir, rm } from "fs/promises"
import { join } from "path"
import { logger } from "@/config/logger"
import { downloadFile, extractZip } from "@/lib/download-utils"
import { folderNames } from "@/config"

// Configuration
const DOWNLOAD_URL = "https://nsl.mpa.se/sensl-v2.0.zip"
const DATA_SOURCES_DIR = join(process.cwd(), folderNames.data_sources)
const TARGET_DIR = join(DATA_SOURCES_DIR, folderNames.nsl)
const ZIP_FILE_PATH = join(DATA_SOURCES_DIR, `${folderNames.nsl}.zip`)

async function main() {
  const startTime = Date.now()
  
  try {
    logger.log("Starting NSL data download...\n")
    
    // Ensure data_sources directory exists
    await mkdir(DATA_SOURCES_DIR, { recursive: true })
    
    // Download the zip file
    await downloadFile(DOWNLOAD_URL, ZIP_FILE_PATH)
    logger.log("")
    
    // Remove existing target directory if it exists
    try {
      await rm(TARGET_DIR, { recursive: true, force: true })
      logger.log(`Removed existing ${TARGET_DIR}\n`)
    } catch (error) {
      // Directory might not exist, that's fine
    }

    // Extract the zip file
    await extractZip(ZIP_FILE_PATH, TARGET_DIR)
    logger.log("")
    
    // Clean up zip file
    await rm(ZIP_FILE_PATH)
    logger.log(`Removed temporary zip file: ${ZIP_FILE_PATH}\n`)
    
    const duration = ((Date.now() - startTime) / 1000).toFixed(2)
    logger.log(`✅ Download and extraction completed in ${duration}s`)
    logger.log(`Data available at: ${TARGET_DIR}`)
    
  } catch (error) {
    logger.error("Error downloading NSL data:", error)
    process.exit(1)
  }
}

main()
