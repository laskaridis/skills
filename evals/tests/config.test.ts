/**
 * Tests loading and validating the config.yml execution config.
 *
 * @module
 */

import { test } from 'vitest';
import assert from 'node:assert/strict';
import path from 'node:path';
import { put, temporary } from './helpers.ts';
import { loadExecutionConfig } from '../lib/config.ts';

test('config maps every execution key to its run option', async (t) => {
  // Given
  const root = await temporary(t);
  const file = await put(
    root,
    'config.yml',
    [
      'execution:',
      '  agent: claude',
      '  agent_model: agent-model',
      '  agent_reasoning: low',
      '  judge_model: judge-model',
      '  judge_reasoning: medium',
      '  skill_dir: ../candidate',
    ].join('\n'),
  );

  // When
  const config = loadExecutionConfig(file, { required: true });

  // Then
  assert.deepEqual(config, {
    agent: 'claude',
    model: 'agent-model',
    reasoning: 'low',
    judgeModel: 'judge-model',
    judgeReasoning: 'medium',
    skill: path.resolve(root, '../candidate'),
  });
});

test('config sets nothing when an optional file is missing', async (t) => {
  // Given
  const root = await temporary(t);

  // When
  const config = loadExecutionConfig(path.join(root, 'config.yml'), {
    required: false,
  });

  // Then
  assert.deepEqual(config, {});
});

for (const [name, content] of [
  ['an empty file', ''],
  ['a commented-out file', '# execution:\n#   agent: claude\n'],
  ['an empty execution', 'execution:\n  # agent: claude\n'],
]) {
  test(`config sets nothing for ${name}`, async (t) => {
    // Given
    const root = await temporary(t);
    const file = await put(root, 'config.yml', content);

    // When
    const config = loadExecutionConfig(file, { required: true });

    // Then
    assert.deepEqual(config, {});
  });
}

test('config rejects a missing required file', async (t) => {
  // Given
  const root = await temporary(t);

  // When
  const act = () =>
    loadExecutionConfig(path.join(root, 'config.yml'), { required: true });

  // Then
  assert.throws(act, /Cannot read config file .*config\.yml/);
});

test('config rejects invalid YAML', async (t) => {
  // Given
  const root = await temporary(t);
  const file = await put(root, 'config.yml', 'execution: [unclosed');

  // When
  const act = () => loadExecutionConfig(file, { required: false });

  // Then
  assert.throws(act, /Invalid YAML in .*config\.yml/);
});

for (const [name, content, error] of [
  [
    'an unknown top-level key',
    'execution:\nother: 1\n',
    /must contain only an execution mapping/,
  ],
  [
    'a non-mapping execution',
    'execution: claude\n',
    /must contain only an execution mapping/,
  ],
  [
    'an unknown execution key',
    'execution:\n  model: x\n',
    /Unknown key execution\.model in .*config\.yml; use agent, agent_model/,
  ],
  [
    'an inherited property name as key',
    'execution:\n  constructor: x\n',
    /Unknown key execution\.constructor in .*config\.yml/,
  ],
  [
    'another inherited property name as key',
    'execution:\n  toString: x\n',
    /Unknown key execution\.toString in .*config\.yml/,
  ],
  [
    'a non-string value',
    'execution:\n  agent_model: 5\n',
    /execution\.agent_model in .*config\.yml must be a non-empty string/,
  ],
  [
    'an empty value',
    'execution:\n  judge_model: " "\n',
    /execution\.judge_model in .*config\.yml must be a non-empty string/,
  ],
  [
    'an unknown agent',
    'execution:\n  agent: other\n',
    /Unknown execution\.agent in .*config\.yml: other; use codex, claude/,
  ],
] as [string, string, RegExp][]) {
  test(`config rejects ${name}`, async (t) => {
    // Given
    const root = await temporary(t);
    const file = await put(root, 'config.yml', content);

    // When
    const act = () => loadExecutionConfig(file, { required: false });

    // Then
    assert.throws(act, error);
  });
}
