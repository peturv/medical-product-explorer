/**
 * Script to download and extract NPL product export zip file
 * Run with: yarn download:npl
 */

import { mkdir, rm } from "fs/promises"
import { join } from "path"
import { logger } from "@/config/logger"
import { downloadFile, extractZip } from "@/lib/download-utils"
import { folderNames } from "@/config"

// Configuration
// TODO: Make this dynamic based on the latest version/date
// TODO: Handle deltas instead of full exports
// TODO: Save hash of the file to compare with future downloads
const DOWNLOAD_FILENAME = "2026-01-22_Total_NPL.zip"
const DOWNLOAD_URL = `https://npl.mpa.se/MpaProductExport/4.5/${DOWNLOAD_FILENAME}`
const DATA_SOURCES_DIR = join(process.cwd(), folderNames.data_sources)
const TARGET_DIR = join(DATA_SOURCES_DIR, folderNames.npl)
const ZIP_FILE_PATH = join(DATA_SOURCES_DIR, `${folderNames.npl}.zip`)

async function main() {
  const startTime = Date.now()
  
  try {
    logger.log("Starting NPL data download...\n")
    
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
    logger.error("Error downloading NPL data:", error)
    process.exit(1)
  }
}

main()
