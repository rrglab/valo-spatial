import test from 'node:test';import assert from 'node:assert/strict';
import {createPropertyConfigurator} from '../src/property-configurator.js';
import {createGlbSceneAdapter} from '../src/glb-scene-adapter.js';
const make=()=>createPropertyConfigurator({rooms:[{id:'kitchen',name:'Kjøkken',objects:['cabinet']},{id:'bath',name:'Bad',objects:['tile']}],adapter:createGlbSceneAdapter({objectIds:['cabinet','tile'],applyMaterial(){}})});
test('room-scoped object changes and state round-trip',()=>{const a=make();a.selectRoom('kitchen');assert.throws(()=>a.setMaterial('tile','slate'));a.selectObject('cabinet');a.setMaterial('cabinet','oak');const state=a.exportState();const b=make();b.importState(state);assert.deepEqual(b.exportState(),state);});
test('invalid room and malformed state are rejected',()=>{const a=make();assert.throws(()=>a.selectRoom('other'));assert.throws(()=>a.importState({version:1,property:{selectedRoom:'other'},scene:{version:1,materials:{}}}));assert.equal(a.selectedRoom,null);});
