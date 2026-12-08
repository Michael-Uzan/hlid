import { MAX_LINE_CHARS } from '../consts/limits';
import { resolveSafePath, toWorkspaceRelative } from '../security/resolveSafePath';
import { safeReadFile } from '../security/safeReadFile';
import type { ReadFileResult, ReadLimits } from '../types/tool';
import type { ReadFileArgs } from '../types/toolArgs';
import { TOOL_ERROR_CODE } from '../consts/toolErrorCodes';
import { ToolError } from '../utils/errors';

const splitLines = (text: string): string[] => {
  const lines = text.split(/\r?\n/);
  if (lines.at(-1) === '') {
    lines.pop();
  }

  return lines;
};

const clip = (line: string): string =>
  line.length > MAX_LINE_CHARS ? `${line.slice(0, MAX_LINE_CHARS)} …[line clipped]` : line;

export async function readFileTool(
  root: string,
  args: ReadFileArgs,
  limits: ReadLimits,
): Promise<ReadFileResult> {
  const real = await resolveSafePath(root, args.path);
  const relPath = toWorkspaceRelative(root, real);
  const lines = splitLines(await safeReadFile(real, relPath, limits.maxFileBytes));
  const totalLines = lines.length;

  const startLine = args.startLine ?? 1;
  if (startLine > totalLines) {
    throw new ToolError(TOOL_ERROR_CODE.OUT_OF_RANGE, `${relPath} has ${totalLines} lines; startLine ${startLine} is past the end`);
  }
  const maxEnd = startLine + limits.maxLinesPerRead - 1;
  const endLine = Math.min(args.endLine ?? maxEnd, maxEnd, totalLines);

  const slice = lines.slice(startLine - 1, endLine).map(clip);
  // Line numbers in the output let the model cite exact ranges as evidence.
  const content = slice.map((line, i) => `${startLine + i}| ${line}`).join('\n');

  return { path: relPath, startLine, endLine, totalLines, hasMore: endLine < totalLines, lines: slice, content };
}
