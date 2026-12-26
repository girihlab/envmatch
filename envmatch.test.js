const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { parse, compare } = require('./envmatch.js');

test('parses common forms', () => {
  const text = '\uFEFF# comment\nA=1\r\nexport B = two\nC=\nD=""\nE= # note\nF=a#b\nnot a variable\n';
  assert.deepEqual([...parse(text)], [['A', true], ['B', true], ['C', false], ['D', false], ['E', false], ['F', true]]);
});
test('multi-line values do not create false variables', () => {
  assert.deepEqual([...parse('KEY="line1\nFAKE=1\nend"\nNEXT=1').keys()], ['KEY', 'NEXT']);
  assert.deepEqual([...parse('KEY="unclosed\nNEXT=1').keys()], ['KEY', 'NEXT']);
  assert.deepEqual([...parse('KEY="say \\"hi\\""\nNEXT=1').keys()], ['KEY', 'NEXT']);
});
test('compares', () => {
  assert.deepEqual(compare('A=x\nB=x\nC=\n', 'A=\nC=\nZ=1\n'), { missing: ['B'], empty: ['A'], extra: ['Z'] });
});
test('command line hides values and sets the exit code', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'envmatch-'));
  const run = (...a) => spawnSync(process.execPath, [path.join(__dirname, 'envmatch.js'), ...a], { cwd: dir, encoding: 'utf8' });
  try {
    assert.equal(run().status, 2);
    fs.writeFileSync(path.join(dir, '.env.example'), 'A=x\n');
    fs.writeFileSync(path.join(dir, '.env'), 'A=hunter2\nB=hunter3\n');
    const ok = run();
    assert.equal(ok.status, 0);
    assert.ok(!ok.stdout.includes('hunter'));
    assert.equal(run('--strict').status, 1);
  } finally { fs.rmSync(dir, { recursive: true }); }
});
