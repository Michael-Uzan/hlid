import type { z } from 'zod';
import type { DIR_ENTRY_TYPE } from '../consts/fileSystem';
import type { Config } from './config';
import type { AgentState } from './state';

export interface ReadLimits {
  maxLinesPerRead: number;
  maxFileBytes: number;
}

export interface ReadFileResult {
  path: string;
  startLine: number;
  endLine: number;
  totalLines: number;
  hasMore: boolean;
  lines: string[]; // clipped, without line numbers
  content: string; // numbered, for the model
}

export type DirEntryType = (typeof DIR_ENTRY_TYPE)[keyof typeof DIR_ENTRY_TYPE];

export interface DirEntry {
  name: string;
  type: DirEntryType;
}

export interface ListDirResult {
  path: string;
  entries: DirEntry[];
  skippedIgnored: string[];
  truncated: boolean;
}

export interface ToolContext {
  root: string;
  config: Config;
  state: AgentState;
  callId: string; // trajectory id of this tool call
}

export interface ToolOutcome {
  content: string; // what the model sees
  isError: boolean;
  invalidArgs: boolean;
}

// What a tool author writes: args arrive already validated and typed.
export interface ToolSpec<S extends z.ZodType> {
  name: string;
  description: string;
  argsSchema: S;
  execute(args: z.output<S>, ctx: ToolContext): Promise<string>;
}

// What the loop sees: raw model input in, outcome out. Built by defineTool.
export interface AgentTool {
  name: string;
  description: string;
  argsSchema: z.ZodType;
  handle(rawInput: unknown, ctx: ToolContext): Promise<ToolOutcome>;
}
