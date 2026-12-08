import { TOOL_NAME } from '../consts/toolNames';
import { ListDirArgsSchema, ReadFileArgsSchema } from '../schemas/toolArgs';
import type { ListDirResult, ReadFileResult } from '../types/tool';
import { defineTool } from './defineTool';
import { listDirTool } from './listDir';
import { readFileTool } from './readFile';

const formatListing = (result: ListDirResult): string => {
  const lines = result.entries.map((e) => `${e.type.padEnd(7)} ${e.name}`);
  const skipped = result.skippedIgnored.length > 0 ? `\n(skipped: ${result.skippedIgnored.join(', ')})` : '';
  const truncated = result.truncated ? '\n(listing truncated)' : '';

  return `Directory ${result.path}:\n${lines.join('\n')}${skipped}${truncated}`;
};

const formatSlice = (result: ReadFileResult): string => {
  const range = `lines ${result.startLine}-${result.endLine} of ${result.totalLines}`;
  const more = result.hasMore ? `\n(more: call again with startLine=${result.endLine + 1})` : '';

  return `File ${result.path} (${range}):\n${result.content}${more}`;
};

export const listDirAgentTool = defineTool({
  name: TOOL_NAME.listDir,
  description: 'List files and subdirectories of a workspace directory. Ignored directories are skipped.',
  argsSchema: ListDirArgsSchema,
  async execute(args, ctx) {
    const result = await listDirTool(ctx.root, args, ctx.config.ignoredDirs);

    return formatListing(result);
  },
});

export const readFileAgentTool = defineTool({
  name: TOOL_NAME.readFile,
  description:
    'Read a slice of a text file. Output lines are numbered "N| code"; cite these exact numbers as evidence. Long files are capped per call: read further slices with startLine.',
  argsSchema: ReadFileArgsSchema,
  async execute(args, ctx) {
    const result = await readFileTool(ctx.root, args, ctx.config);
    const { path, startLine, endLine, lines } = result;
    ctx.state.readLog.push({ path, startLine, endLine, lines, callId: ctx.callId }); // grounding source of truth

    return formatSlice(result);
  },
});
