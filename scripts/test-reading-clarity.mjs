import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { HISTORY_KEY, PERSON_KEY, SAVE_KEY, saveReading, loadHistory, clearReadings } from '../lib/reading-history.mjs';
const require = createRequire(import.meta.url);
const { computeCharts } = require('../lib/charts.js');
const { computeWestern } = require('../lib/astro.js');
const timed = ['八字','紫微','七政四余','西洋星盘','吠陀','人类图'];
const person = {year:1990,month:1,day:1,hour:12,minute:0,gender:'女',latitude:1.35,longitude:103.82,tzHours:8};
for (const override of [{hourUnknown:true}, {hour:null}, {hour:undefined}, {hour:''}]) {
  test(`unknown time blocks every time-dependent system: ${JSON.stringify(override)}`, () => {
    const result = computeCharts({...person,...override}, [...timed,'灵数','玛雅']);
    for (const name of timed) {
      assert.equal(result[name].code,'BIRTH_TIME_REQUIRED');
      assert.equal(Object.keys(result[name]).length,2);
    }
    assert.deepEqual(result.systems,['灵数','玛雅']);
    assert.equal(result.input.hour,null);
    assert.equal(result.input.hourUnknown,true);
    assert.ok(result.timeNotice);
  });
}
test('known midnight is valid and retains the original Western engine output', () => {
  const input = {...person,hour:0};
  const result = computeCharts(input,['西洋星盘']);
  assert.deepEqual(result['西洋星盘'],computeWestern(new Date(Date.UTC(1989,11,31,16)),1.35,103.82));
  assert.deepEqual(result.systems,['西洋星盘']);
});
function storage() { const data=new Map(); return { getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k) }; }
const entry={charts:{mode:'single'},reading:'Synthetic test'};
test('saving is opt-in, disabling preserves old records, clearing stops late responses', () => {
  const s=storage();
  assert.equal(saveReading(s,entry,person),false);
  assert.equal(s.getItem(HISTORY_KEY),null);
  s.setItem(SAVE_KEY,'true');
  assert.equal(saveReading(s,entry,person),true);
  assert.equal(loadHistory(s).length,1);
  s.setItem(SAVE_KEY,'false');
  assert.equal(saveReading(s,entry,person),false);
  assert.equal(loadHistory(s).length,1);
  clearReadings(s);
  assert.equal(s.getItem(PERSON_KEY),null);
  assert.equal(s.getItem(HISTORY_KEY),null);
  assert.equal(saveReading(s,entry,person),false);
});
test('history caps at twenty and invalid JSON does not crash', () => {
  const s=storage();s.setItem(SAVE_KEY,'true');s.setItem(HISTORY_KEY,'invalid');
  assert.deepEqual(loadHistory(s),[]);
  for(let i=0;i<25;i++) saveReading(s,{...entry,at:i},null);
  assert.equal(loadHistory(s).length,20);
  assert.equal(loadHistory(s)[0].at,24);
  assert.equal(s.getItem(PERSON_KEY),null);
});
