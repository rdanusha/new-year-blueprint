import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const source = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const boundary = source.indexOf('function loadState()');
assert(boundary > 0);
const parse = vm.runInNewContext(source.slice(0, boundary) + '\nparseBlueprint');
const goal = {id:'goal-1',pillar:'career',quarter:'Q1',priority:'P2',text:'Build a portfolio',done:false};
test('valid import retains fields and drops unknown fields', () => {
  const value = parse(JSON.stringify({word:'Focus',goals:[{...goal,extra:42}]}));
  assert.deepEqual(JSON.parse(JSON.stringify(value)),{word:'Focus',goals:[goal]});
});
test('invalid root, enums, duplicate IDs, invalid types and oversized imports are rejected', () => {
  for (const raw of ['{','null', JSON.stringify({word:'Focus',goals:[goal,goal]}), ' '.repeat(524289)]) assert.throws(()=>parse(raw));
  for (const patch of [{pillar:'unknown'},{id:''},{quarter:'Q5'},{priority:'P5'},{text:' '},{done:1}]) assert.throws(()=>parse(JSON.stringify({word:'',goals:[{...goal,...patch}]})));
});
