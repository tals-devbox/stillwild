import test from 'node:test';
import assert from 'node:assert/strict';
import {LEVELS} from '../src/levels.js';
import {FIELD_NOTES,getFieldNote} from '../src/field-notes.js';

test('every authored specimen unlocks its own correctly named field observation',()=>{
 const keys=[],descriptions=[];
 for(const level of LEVELS)for(const sample of level.samples){
  const key=`${level.id}/${sample.id}`,note=FIELD_NOTES[key];keys.push(key);
  assert.equal(note?.name,sample.name,`field-note identity ${key}`);
  const description=getFieldNote(level.id,sample);assert.equal(typeof description,'string');
  assert.ok(description.length>80&&description.length<400,`concise observation ${key}`);descriptions.push(description);
 }
 assert.equal(keys.length,20);assert.equal(new Set(descriptions).size,20,'discoveries must not repeat one filler paragraph');
 assert.deepEqual(Object.keys(FIELD_NOTES).sort(),keys.sort(),'no missing or stale entries');
});

test('new, missing or renamed specimens safely retain the normal journal fallback',()=>{
 assert.equal(getFieldNote('unknown',{id:'sample-0',name:'Breath moss'}),null);
 assert.equal(getFieldNote('chapter-1',{id:'sample-0',name:'A future specimen'}),null);
 assert.equal(getFieldNote('chapter-1',undefined),null);
 assert.equal(getFieldNote(undefined,{}),null);
});
