import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('SAM templates exclude optional paid monitoring and WAF resources', async () => {
  for (const file of ['template.yaml', 'artifacts.yaml']) {
    const source = await readFile(new URL('../infra/' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /AWS::(?:CloudWatch::(?:Alarm|CompositeAlarm|Dashboard)|Logs::MetricFilter|WAFv2::WebACL)\b/, file);
  }
});
