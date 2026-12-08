import type { ToolDefinition } from '../types/llm';
import type { AgentTool } from '../types/tool';
import { toToolInputSchema } from '../utils/toolSchema';
import { listDirAgentTool, readFileAgentTool } from './fileTools';
import { recordObservationTool, submitReportTool } from './reportTools';

// Adding a tool = write it with defineTool + add it to the list in buildToolRegistry.
export class ToolRegistry {
  private readonly byName: Map<string, AgentTool>;
  readonly definitions: ToolDefinition[]; // built once: identical bytes every call keeps the prompt cache warm

  constructor(tools: AgentTool[]) {
    this.byName = new Map(tools.map((t) => [t.name, t]));
    this.definitions = tools.map((t) => ({
      name: t.name,
      description: t.description,
      inputSchema: toToolInputSchema(t.argsSchema),
    }));
  }

  get(name: string): AgentTool | undefined {
    return this.byName.get(name);
  }

  names(): string[] {
    return [...this.byName.keys()];
  }
}

export const buildToolRegistry = (): ToolRegistry =>
  new ToolRegistry([listDirAgentTool, readFileAgentTool, recordObservationTool, submitReportTool]);
