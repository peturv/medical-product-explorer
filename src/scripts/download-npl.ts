/**
 * Script to download and extract NPL product export zip file
 * Run with: yarn download:npl
 */

import { mkdir, rm } from "fs/promises"
import { join } from "path"
import https from "https"
import { logger } from "@/config/logger"
import { downloadFile, extractZip } from "@/lib/download-utils"
import { folderNames } from "@/config"

// Configuration
// TODO: Handle deltas instead of full exports
// TODO: Save hash of the file to compare with future downloads
const DOWNLOAD_BASE_URL = "https://npl.mpa.se/MpaProductExport"
const DATA_SOURCES_DIR = join(process.cwd(), folderNames.data_sources)
const TARGET_DIR = join(DATA_SOURCES_DIR, folderNames.npl)

type VersionDir = {
  major: number
  minor: number
  version: string // `${major}.${minor}`
}

type TotalFile = {
  filename: string // e.g. `2026-03-25_Total_NPL.zip`
  isoDate: string // e.g. `2026-03-25`
}

async function fetchDirectoryListing(url: string, redirectsRemaining = 5): Promise<string> {
  return new Promise((resolve, reject) => {
    https
      .get(url, (response) => {
        if (
          (response.statusCode === 301 || response.statusCode === 302) &&
          response.headers.location &&
          redirectsRemaining > 0
        ) {
          const nextUrl = new URL(response.headers.location, url).toString()
          response.resume()
          fetchDirectoryListing(nextUrl, redirectsRemaining - 1).then(resolve).catch(reject)
          return
        }

        if (response.statusCode !== 200) {
          response.resume()
          reject(
            new Error(
              `Failed to fetch directory listing: ${response.statusCode} ${response.statusMessage}`,
            ),
          )
          return
        }

        response.setEncoding("utf8")
        let html = ""
        response.on("data", (chunk) => {
          html += chunk
        })
        response.on("end", () => resolve(html))
      })
      .on("error", reject)
  })
}

function getHighestVersion(versions: VersionDir[]): VersionDir {
  return versions.sort((a, b) => {
    if (a.major !== b.major) return a.major - b.major
    return a.minor - b.minor
  })[versions.length - 1]
}

function parseVersionDirs(listingHtml: string): VersionDir[] {
  // Root directory listing should contain links like: href="4.5/"
  // Be tolerant about whether the link includes the full path and whether it ends with a slash.
  // Examples we might see:
  //  href="4.5/"
  //  href='./4.5/'
  //  href='/MpaProductExport/4.5/'
  const versionHrefRegex = /href=['"][^'"]*?(\d+)\.(\d+)\/?['"]/gi
  const versions: VersionDir[] = []
  const seen = new Set<string>()

  for (const match of listingHtml.matchAll(versionHrefRegex)) {
    const major = Number(match[1])
    const minor = Number(match[2])
    const version = `${major}.${minor}`

    if (!Number.isFinite(major) || !Number.isFinite(minor)) continue
    if (seen.has(version)) continue
    seen.add(version)

    versions.push({ major, minor, version })
  }

  // Fallback: if the href parsing didn't match, try extracting raw `${major}.${minor}` patterns.
  if (versions.length === 0) {
    const anyVersionRegex = /(\d+)\.(\d+)\/?/g
    for (const match of listingHtml.matchAll(anyVersionRegex)) {
      const major = Number(match[1])
      const minor = Number(match[2])
      const version = `${major}.${minor}`
      if (!Number.isFinite(major) || !Number.isFinite(minor)) continue
      if (seen.has(version)) continue
      seen.add(version)
      versions.push({ major, minor, version })
    }
  }

  return versions
}

function parseLatestTotalFile(listingHtml: string): TotalFile | null {
  // Version directory listing should contain links like:
  // href="2026-03-25_Total_NPL.zip"
  const totalFileRegex = /href=['"][^'"]*?(\d{4}-\d{2}-\d{2})_Total_NPL\.zip['"]/gi

  const files: TotalFile[] = []

  for (const match of listingHtml.matchAll(totalFileRegex)) {
    const isoDate = match[1]

    if (!isoDate) continue

    // We know the filename format is `${isoDate}_Total_NPL.zip` (as per naming convention).
    files.push({ filename: `${isoDate}_Total_NPL.zip`, isoDate })
  }

  if (files.length === 0) return null

  // ISO dates are lexicographically sortable as strings.
  files.sort((a, b) => a.isoDate.localeCompare(b.isoDate))
  return files[files.length - 1]
}

async function resolveDownloadTarget() {
  const baseListingUrl = `${DOWNLOAD_BASE_URL}/`
  logger.log(`Fetching NPL base directory listing: ${baseListingUrl}\n`)
  const baseListingHtml = await fetchDirectoryListing(baseListingUrl)

  const versionDirs = parseVersionDirs(baseListingHtml)
  logger.log(`Parsed ${versionDirs.length} version directories from base listing\n`)
  if (versionDirs.length === 0) {
    const snippet = baseListingHtml.slice(0, 500).replace(/\s+/g, " ")
    throw new Error(`No version directories found at ${baseListingUrl}. Snippet: ${snippet}`)
  }

  const highestVersion = getHighestVersion(versionDirs)
  logger.log(`Resolved DOWNLOAD_VERSION: ${highestVersion.version}\n`)

  const versionListingUrl = `${DOWNLOAD_BASE_URL}/${highestVersion.version}/`
  logger.log(`Fetching NPL version directory listing: ${versionListingUrl}\n`)
  const versionListingHtml = await fetchDirectoryListing(versionListingUrl)

  const latestTotalFile = parseLatestTotalFile(versionListingHtml)
  if (!latestTotalFile) {
    throw new Error(`No *_Total_NPL.zip files found at ${versionListingUrl}`)
  }

  logger.log(`Resolved DOWNLOAD_FILENAME: ${latestTotalFile.filename}\n`)
  return { downloadVersion: highestVersion.version, downloadFilename: latestTotalFile.filename }
}

async function main() {
  const startTime = Date.now()
  
  try {
    logger.log("Starting NPL data download...\n")
    
    // Ensure data_sources directory exists
    await mkdir(DATA_SOURCES_DIR, { recursive: true })

    const { downloadVersion, downloadFilename } = await resolveDownloadTarget()
    const downloadUrl = `${DOWNLOAD_BASE_URL}/${downloadVersion}/${downloadFilename}`
    const zipFilePath = join(DATA_SOURCES_DIR, `${folderNames.npl}-${downloadVersion}-${downloadFilename}`)
    logger.log(`Downloading: ${downloadUrl}\n`)
    
    // Download the zip file
    await downloadFile(downloadUrl, zipFilePath)
    logger.log("")
    
    // Remove existing target directory if it exists
    try {
      await rm(TARGET_DIR, { recursive: true, force: true })
      logger.log(`Removed existing ${TARGET_DIR}\n`)
    } catch (error) {
      // Directory might not exist, that's fine
    }

    // Extract the zip file
    await extractZip(zipFilePath, TARGET_DIR)
    logger.log("")
    
    // Clean up zip file
    await rm(zipFilePath)
    logger.log(`Removed temporary zip file: ${zipFilePath}\n`)
    
    const duration = ((Date.now() - startTime) / 1000).toFixed(2)
    logger.log(`✅ Download and extraction completed in ${duration}s`)
    logger.log(`Data available at: ${TARGET_DIR}`)
    
  } catch (error) {
    logger.error("Error downloading NPL data:", error)
    process.exit(1)
  }
}

main()
