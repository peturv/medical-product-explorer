/**
 * Common utilities for downloading and extracting files
 */

import { createWriteStream } from "fs"
import https from "https"
import AdmZip from "adm-zip"
import { logger } from "@/config/logger"

/**
 * Downloads a file from a URL to a destination path
 * @param url - The URL to download from
 * @param destination - The file path where the download should be saved
 * @returns Promise that resolves when download is complete
 */
export async function downloadFile(url: string, destination: string): Promise<void> {
  return new Promise((resolve, reject) => {
    logger.log(`Downloading ${url}...`)
    
    const file = createWriteStream(destination)
    
    https.get(url, (response) => {
      if (response.statusCode === 301 || response.statusCode === 302) {
        // Handle redirect
        if (response.headers.location) {
          file.close()
          return downloadFile(response.headers.location, destination)
            .then(resolve)
            .catch(reject)
        }
      }
      
      if (response.statusCode !== 200) {
        file.close()
        reject(new Error(`Failed to download: ${response.statusCode} ${response.statusMessage}`))
        return
      }
      
      const totalSize = parseInt(response.headers["content-length"] || "0", 10)
      let downloadedSize = 0
      
      response.on("data", (chunk) => {
        downloadedSize += chunk.length
        if (totalSize > 0) {
          const percent = ((downloadedSize / totalSize) * 100).toFixed(1)
          process.stdout.write(`\rDownloaded: ${percent}% (${(downloadedSize / 1024 / 1024).toFixed(2)} MB / ${(totalSize / 1024 / 1024).toFixed(2)} MB)`)
        }
      })
      
      response.pipe(file)
      
      file.on("finish", () => {
        file.close()
        console.log() // New line after progress
        logger.log("Download completed")
        resolve()
      })
    }).on("error", (err) => {
      file.close()
      reject(err)
    })
  })
}

/**
 * Extracts a zip file to a destination directory
 * @param zipPath - The path to the zip file
 * @param extractTo - The directory where files should be extracted
 * @returns Promise that resolves when extraction is complete
 */
export async function extractZip(zipPath: string, extractTo: string): Promise<void> {
  logger.log(`Extracting ${zipPath} to ${extractTo}...`)
  
  try {
    const zip = new AdmZip(zipPath)
    zip.extractAllTo(extractTo, true) // true = overwrite existing files
    logger.log("Extraction completed")
  } catch (error) {
    throw new Error(`Failed to extract zip: ${error instanceof Error ? error.message : String(error)}`)
  }
}
