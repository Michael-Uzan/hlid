import type { CLI_OPTIONS } from '../consts/cli';

type OptionValue<O> = O extends { type: 'boolean' } ? boolean : string;

export type CliValues = { [K in keyof typeof CLI_OPTIONS]?: OptionValue<(typeof CLI_OPTIONS)[K]> };

export interface OutputPaths {
  dir: string;
  markdown: string;
  json: string;
  trajectory: string;
}
