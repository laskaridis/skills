/**
 * Owns the config.yml run configuration files.
 *
 * Responsibilities:
 * - read and validate the optional config file
 * - map its execution settings to run option names
 *
 * @module
 */

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { AGENT_NAMES, type AgentName } from './agents.ts';
import { exactKeys, nonempty, object } from './utils.ts';

/**
 * Execution settings from a config file, keyed by run option name. Each is
 * absent when the file does not set it. `skill` is an absolute path.
 */
export interface ExecutionConfig {
  agent?: AgentName;
  model?: string;
  reasoning?: string;
  judgeModel?: string;
  judgeReasoning?: string;
  skill?: string;
}

/** File name of the optional config files in the evals root and each suite. */
export const CONFIG_FILE = 'config.yml';

/**
 * Reads the execution settings of a config file. `skill_dir` is resolved
 * relative to the file's directory.
 * @param file Path to the config file.
 * @param required When false, a missing file yields no settings.
 * @returns The settings the file sets; none for an empty document or an empty
 * `execution`.
 * @throws When the file is unreadable (or missing and required), is not valid
 * YAML, or holds unknown keys or invalid values.
 */
export function loadExecutionConfig(
  file: string,
  { required }: { required: boolean },
): ExecutionConfig {
  const document = _readConfigFile(file, required);

  // A missing, empty or all-commented file sets nothing.
  if (
    document === null ||
    (exactKeys(document, ['execution']) && document.execution === null)
  ) {
    return {};
  }

  if (!exactKeys(document, ['execution']) || !object(document.execution)) {
    throw new Error(`${file} must contain only an execution mapping`);
  }

  const config: ExecutionConfig = {};

  for (const [key, value] of Object.entries(document.execution)) {
    const name = Object.hasOwn(OPTION_NAMES, key) ? OPTION_NAMES[key] : null;

    if (!name) {
      throw new Error(
        `Unknown key execution.${key} in ${file}; use ${Object.keys(OPTION_NAMES).join(', ')}`,
      );
    }

    if (!nonempty(value)) {
      throw new Error(`execution.${key} in ${file} must be a non-empty string`);
    }

    (config as Record<string, string>)[name] = value;
  }

  if (config.agent && !AGENT_NAMES.includes(config.agent)) {
    throw new Error(
      `Unknown execution.agent in ${file}: ${config.agent}; use ${AGENT_NAMES.join(', ')}`,
    );
  }

  if (config.skill) {
    config.skill = path.resolve(path.dirname(file), config.skill);
  }

  return config;
}

const OPTION_NAMES: Record<string, keyof ExecutionConfig> = {
  agent: 'agent',
  agent_model: 'model',
  agent_reasoning: 'reasoning',
  judge_model: 'judgeModel',
  judge_reasoning: 'judgeReasoning',
  skill_dir: 'skill',
};

// Parses the file; null when it is missing and not required, or empty.
function _readConfigFile(file: string, required: boolean): unknown {
  let text: string;

  try {
    text = readFileSync(file, 'utf8');
  } catch (error: any) {
    if (error.code === 'ENOENT' && !required) {
      return null;
    }

    throw new Error(`Cannot read config file ${file}: ${error.message}`, {
      cause: error,
    });
  }

  try {
    return parse(text);
  } catch (error: any) {
    throw new Error(`Invalid YAML in ${file}: ${error.message}`, {
      cause: error,
    });
  }
}
