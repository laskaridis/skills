#!/usr/bin/env -S node --experimental-strip-types
import type { Control } from './lib/controls.ts';
import type { CaseDefinition } from './lib/cases.ts';
import type { Transport } from './lib/execution.ts';
import * as fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCase, loadCases } from './lib/cases.ts';
import { calibrate } from './lib/calibration.ts';
import { loadJudgeControls } from './lib/controls.ts';
import {
  CONFIG_FILE,
  loadExecutionConfig,
  type ExecutionConfig,
} from './lib/config.ts';
import { loadDeterministicChecksFor } from './lib/checks.ts';
import type { AgentName } from './lib/agents.ts';
import { AGENT_NAMES, DEFAULT_AGENT, getAgent } from './lib/agents.ts';
import { writeJSON } from './lib/utils.ts';
import {
  compareResults,
  infrastructureFailure,
  observedSettings,
  report,
} from './lib/reporting.ts';
import { preflight, type PreflightOptions } from './lib/preflight.ts';
import {
  buildRunResults,
  type ResultsOptions,
  type RunResults,
} from './lib/results.ts';
import { runCase, type CaseOptions } from './lib/run-case.ts';
import {
  busy,
  printCalibration,
  printCase,
  printHeader,
  printSummary,
} from './lib/ui.ts';

/** Resolved settings for an eval run, including optional injectable transport and checks. */
export interface RunOptions
  extends CaseOptions, PreflightOptions, ResultsOptions {
  create?: boolean;
  help?: boolean;
  /** Config file given by --config; absolute once resolved. */
  config?: string;
}

const HERE = path.dirname(fileURLToPath(import.meta.url));

const REPO = path.dirname(HERE);

/**
 * Parses CLI arguments into run options. Each execution setting comes from
 * the most specific source that sets it: CLI flag, `--config FILE`,
 * `<evalRoot>/skills/<skill>/config.yml`, `<evalRoot>/config.yml`, then the
 * built-in default.
 * @param argv Arguments after the script name: the skill name, then flags.
 * @param evalRoot The evals directory holding the default config file.
 * @throws When arguments or the config file are invalid, or no model is set.
 */
export function argumentsFor(argv: string[], evalRoot = HERE): RunOptions {
  const options = { calibrate: false } as RunOptions;
  const names: Record<
    string,
    | 'skill'
    | 'model'
    | 'judgeModel'
    | 'reasoning'
    | 'judgeReasoning'
    | 'compare'
    | 'case'
    | 'config'
  > = {
    '--skill': 'skill',
    '--model': 'model',
    '--judge-model': 'judgeModel',
    '--reasoning': 'reasoning',
    '--judge-reasoning': 'judgeReasoning',
    '--compare': 'compare',
    '--case': 'case',
    '--config': 'config',
  };

  if (argv[0] && !argv[0].startsWith('--')) {
    options.skillName = argv[0];
  }

  for (let i = options.skillName ? 1 : 0; i < argv.length; i++) {
    const arg = argv[i];

    if (arg === '--calibrate') {
      options.calibrate = true;
      continue;
    }

    if (arg === '--no-skill') {
      options.noSkill = true;
      continue;
    }

    if (arg === '--no-checks') {
      options.noChecks = true;
      continue;
    }

    if (arg === '--create') {
      options.create = true;
      continue;
    }

    if (arg === '--help') {
      options.help = true;
      continue;
    }

    if (arg === '--agent') {
      const value = argv[++i];

      if (!AGENT_NAMES.includes(value as AgentName)) {
        throw new Error(
          `Unknown --agent: ${value}; use ${AGENT_NAMES.join(', ')}`,
        );
      }

      options.agent = value as AgentName;
      continue;
    }

    if (!names[arg] || !argv[i + 1] || argv[i + 1].startsWith('--')) {
      throw new Error(`Invalid/missing argument: ${arg}`);
    }

    options[names[arg]] = argv[++i];
  }

  if (options.help) {
    return options;
  }

  if (!options.skillName) {
    throw new Error('A skill name is required; use --help');
  }

  if (
    options.skillName &&
    !/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(options.skillName)
  ) {
    throw new Error('Unsafe skill name');
  }

  if (options.noSkill && options.skill) {
    throw new Error('--no-skill and --skill are mutually exclusive');
  }

  if (options.config) {
    options.config = path.resolve(options.config);
  }

  // Loaded before --create so an invalid or missing config fails early.
  const { config, skillSource } = _loadConfig(
    evalRoot,
    options.skillName,
    options.config,
  );

  if (options.create) {
    if (!options.case) {
      throw new Error('--create requires --case');
    }

    return options;
  }

  options.agent ??= config.agent ?? DEFAULT_AGENT;
  const model = options.model ?? config.model;

  if (!model) {
    throw new Error(
      '--model is required (or execution.agent_model in a config file); use --help',
    );
  }

  options.model = model;
  options.reasoning ??= config.reasoning ?? 'high';
  options.judgeModel ??= config.judgeModel ?? options.model;
  options.judgeReasoning ??= config.judgeReasoning ?? options.reasoning;

  if (options.noSkill) {
    options.skill = '';
  } else if (options.skill) {
    options.skill = path.resolve(options.skill);
  } else if (config.skill) {
    // The root config applies to every suite; guard against installing the wrong skill.
    const name = path.basename(config.skill);

    if (
      skillSource === path.join(evalRoot, CONFIG_FILE) &&
      name !== options.skillName
    ) {
      throw new Error(
        `execution.skill_dir in ${skillSource} points to '${name}' but the suite is '${options.skillName}'; use --skill or --no-skill`,
      );
    }

    options.skill = config.skill;
  } else {
    options.skill = path.join(REPO, 'skills', options.skillName);
  }

  if (options.compare) {
    options.compare = path.resolve(options.compare);
  }

  return options;
}

export interface SuiteRun {
  // options.signal cancels the run: no new case or calibration starts after it.
  options: RunOptions;
  runtime: string;
  directory: string;
  cases: CaseDefinition[];
  controls: Control[] | null;
  results: RunResults;
  persist: () => Promise<void>;
}

// Runs the selected cases (then calibration) into `results`. Never touches
// `process`: signals and exit codes belong to the caller.
export async function runSuite({
  options,
  runtime,
  directory,
  cases,
  controls,
  results,
  persist,
}: SuiteRun): Promise<void> {
  const cancelled = () => options.signal?.aborted ?? false;

  for (const item of cases.filter(
    (c) => !options.case || c.id === options.case,
  )) {
    if (cancelled()) {
      break;
    }

    const result = await busy(item.id, () =>
      runCase(options, runtime, directory, item),
    );

    results.cases.push(result);
    printCase(result);
    await persist();
  }

  if (options.calibrate && !cancelled()) {
    const selected =
      controls && options.case
        ? controls.filter((c) => c.caseId === options.case)
        : controls;

    results.calibration =
      selected && options.case && selected.length === 0
        ? {
            status: 'unavailable',
            reason: `No judge controls for case ${options.case}.`,
          }
        : await busy('calibration', () =>
            calibrate(options, runtime, directory, cases, selected),
          );
    printCalibration(results.calibration);
  }

  results.cancelled = cancelled() || undefined;
  await persist();
}

export async function main(
  argv = process.argv.slice(2),
  {
    evalRoot = HERE,
    transport,
  }: { evalRoot?: string; transport?: Transport } = {},
) {
  const options = argumentsFor(argv, evalRoot);

  if (options.help) {
    console.log(
      'pnpm eval SKILL [--model MODEL] [--config FILE] [--agent codex|claude] [--skill DIR | --no-skill] [--no-checks] [--case CASE_ID] [--judge-model MODEL] [--reasoning high] [--judge-reasoning high] [--compare RESULTS.json] [--calibrate]\n       pnpm eval SKILL --case CASE_ID --create',
    );
    return;
  }

  if (options.create) {
    const created = await createCase(
      path.join(evalRoot, 'skills', options.skillName),
      options.case!,
    );

    console.log(`Created ${created}`);
    console.log(
      `Edit prompt.md, expected.md and fixtures/, then run: pnpm eval ${options.skillName} --case ${options.case} --model MODEL`,
    );
    return;
  }

  options.transport = transport;
  const agent = getAgent(options.agent);
  const suite = path.join(evalRoot, 'skills', options.skillName);
  const { previous, cliVersion } = await preflight(options, suite);

  const started = Date.now();
  const runId =
    new Date().toISOString().replace(/[:.]/g, '-') + '-' + process.pid;
  const directory = path.join(suite, 'artifacts', runId);

  await fs.mkdir(directory, { recursive: true });
  const cases = await loadCases(suite, options.skillName, agent.skillDir);

  options.grading = path.join(HERE, 'grading');
  // Everything loads from the live sources; skill_hash and inputs_hash record
  // which versions this run used.
  options.checkCase = options.noChecks
    ? undefined
    : (await loadDeterministicChecksFor(suite))?.checkCase;
  const controls = options.calibrate
    ? await loadJudgeControls(suite, cases)
    : null;
  const results = await buildRunResults({
    options,
    agent,
    runId,
    cliVersion,
    suite,
    repo: REPO,
  });

  const persist = async () => {
    results.observed_settings = observedSettings(results);

    if (previous) {
      results.comparison = compareResults(previous, results);
    }

    await writeJSON(path.join(directory, 'results.json'), results);
    await fs.writeFile(path.join(directory, 'report.md'), report(results));
  };

  const runtime = await fs.mkdtemp(
    path.join(os.tmpdir(), 'skill-eval-runtime-'),
  );

  const cancellation = new AbortController();
  const onInterrupt = () => cancellation.abort();

  options.signal = cancellation.signal;
  process.once('SIGINT', onInterrupt);
  process.once('SIGTERM', onInterrupt);

  try {
    await agent.prepareRuntime(runtime);

    printHeader(results, directory);
    await persist();

    await runSuite({
      options,
      runtime,
      directory,
      cases,
      controls,
      results,
      persist,
    });

    printSummary(results, directory, Date.now() - started);

    if (results.cancelled) {
      process.exitCode = 130;
    } else if (infrastructureFailure(results)) {
      process.exitCode = 2;
    }

    return { directory, results };
  } finally {
    process.removeListener('SIGINT', onInterrupt);
    process.removeListener('SIGTERM', onInterrupt);
    await fs.rm(runtime, { recursive: true, force: true });
  }
}

/**
 * Merges config layers per key, least to most specific: the evals root file,
 * the suite file, then the --config file (which must exist).
 * @returns The merged settings and the file that supplied skill_dir.
 */
function _loadConfig(evalRoot: string, skillName: string, explicit?: string) {
  const layers = [
    { file: path.join(evalRoot, CONFIG_FILE), required: false },
    {
      file: path.join(evalRoot, 'skills', skillName, CONFIG_FILE),
      required: false,
    },
    ...(explicit ? [{ file: explicit, required: true }] : []),
  ];
  let config: ExecutionConfig = {};
  let skillSource = '';

  for (const { file, required } of layers) {
    const layer = loadExecutionConfig(file, { required });

    if (layer.skill) {
      skillSource = file;
    }

    config = { ...config, ...layer };
  }

  return { config, skillSource };
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  await main().catch((error) => {
    console.error(error.stack);
    process.exitCode = 2;
  });
}
