import { open, type FileHandle } from 'node:fs/promises';
import { READ_FLAGS } from '../consts/fileSystem';
import { BINARY_SNIFF_BYTES } from '../consts/limits';
import { TOOL_ERROR_CODE } from '../consts/toolErrorCodes';
import { ToolError } from '../utils/errors';

export async function safeReadFile(realPath: string, displayPath: string, maxBytes: number): Promise<string> {
  let handle: FileHandle;
  try {
    handle = await open(realPath, READ_FLAGS);
  } catch {
    throw new ToolError(TOOL_ERROR_CODE.NOT_FOUND, `Cannot open ${displayPath}`);
  }

  try {
    const info = await handle.stat();
    if (!info.isFile()) {
      throw new ToolError(TOOL_ERROR_CODE.NOT_A_FILE, `${displayPath} is not a regular file`);
    }
    if (info.size > maxBytes) {
      throw new ToolError(TOOL_ERROR_CODE.TOO_LARGE, `${displayPath} is ${info.size} bytes (limit ${maxBytes})`);
    }
    const buffer = await handle.readFile();
    if (buffer.subarray(0, BINARY_SNIFF_BYTES).includes(0)) {
      throw new ToolError(TOOL_ERROR_CODE.BINARY, `${displayPath} looks binary; skipped`);
    }

    return buffer.toString('utf8');
  } finally {
    await handle.close();
  }
}
