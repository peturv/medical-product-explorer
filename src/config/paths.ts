export const folderNames: Record<string, string> = {
  data_sources: process.env.FOLDER_DATA_SOURCES ?? "data_sources",
  npl: process.env.FOLDER_NPL ?? "npl-4.5",
  nsl: process.env.FOLDER_NSL ?? "sensl-v2.0",
}
