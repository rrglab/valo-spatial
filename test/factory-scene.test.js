import test from 'node:test';
import assert from 'node:assert/strict';
import {createFactoryScene,factory,simulateOperation,fromFactoryExport} from '../src/factory-scene.js';

test('factory scene preserves stable operation IDs',()=>{
 assert.equal(factory.objects[0].id,factory.objects[0].operationId);
 assert.deepEqual(factory.objects.map(x=>x.operationId),['receive','pick','pack']);
});
test('rejects duplicate or missing operation identities',()=>{
 const a=factory.objects[0];
 assert.throws(()=>createFactoryScene({operations:[a,{...a}]}),/Duplicate/);
 assert.throws(()=>createFactoryScene({operations:[{...a,id:''}]}),/Invalid operation/);
});
test('rejects invalid estimates and coordinates',()=>{
 const a=factory.objects[0];
 assert.throws(()=>createFactoryScene({operations:[{...a,savedMinutes:181}]}),/Invalid simulation/);
 assert.throws(()=>createFactoryScene({operations:[{...a,x:101}]}),/Invalid hotspot/);
});
test('simulation is deterministic and has no effect',()=>{
 const outcome=simulateOperation(factory,'receive');
 assert.deepEqual(outcome,{status:'SIMULATION_ONLY',effect:false,operationId:'receive',baselineMinutes:180,alternativeMinutes:98,savedMinutes:82,source:'ILLUSTRATIVE_SYNTHETIC'});
 assert.throws(()=>simulateOperation(factory,'unknown'),/Unknown/);
 assert.throws(()=>{outcome.effect=true},TypeError);
});
test('scene source is cloned to avoid accidental coupling',()=>{
 const scene=createFactoryScene();scene.objects[0].steps.push('local mutation');
 assert.ok(!factory.objects[0].steps.includes('local mutation'));
});
test('Factory export preserves provenance without upgrading evidence',()=>{
 const a=factory.objects[0];const payload={schemaVersion:'valo.factory.spatial.v1',sourceId:'factory-export-test',observedAt:'2026-11-05T18:00:00Z',operations:[{operationId:'source-42',name:a.name,details:a.details,proposal:a.proposal,steps:a.steps,manualMinutes:a.manualMinutes,savedMinutes:a.savedMinutes}]};
 const scene=fromFactoryExport(payload);
 assert.equal(scene.objects[0].operationId,'source-42');
 assert.equal(scene.provenance.standing,'SOURCE_ASSERTED_UNVERIFIED');
 assert.throws(()=>fromFactoryExport({...payload,schemaVersion:'unknown'}),/envelope/);
 assert.throws(()=>fromFactoryExport({...payload,observedAt:'2026-11-05'}),/timestamp/);
});
