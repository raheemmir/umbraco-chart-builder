import { csvToTabSeparated } from '../parsing/convert-to-tab-separated.js';

const CSV_FILE_SIZE_LIMIT_IN_MEGABYTES = 5;

const BYTES_PER_MEGABYTE = 1024 * 1024;

export async function readCsvFile(file) {
  if (file.size > CSV_FILE_SIZE_LIMIT_IN_MEGABYTES * BYTES_PER_MEGABYTE) {
    return {
      text: '',
      notices: [{ level: 'warning', text: `“${file.name}” is larger than ${CSV_FILE_SIZE_LIMIT_IN_MEGABYTES} MB and was not imported.` }],
      message: '',
    };
  }
  const { text, notices } = csvToTabSeparated(await file.text());
  return { text, notices, message: text ? `Imported “${file.name}”.` : '' };
}
