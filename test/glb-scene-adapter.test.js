import test from "node:test";import assert from "node:assert/strict";
import {createGlbSceneAdapter} from "../src/glb-scene-adapter.js";
test("stable object selection and material state round-trip",()=>{
 const applied=[],selected=[];
 const make=()=>createGlbSceneAdapter({objectIds:["kitchen","living"],applyMaterial:(...x)=>applied.push(x),onSelect:id=>selected.push(id)});
 const a=make();assert.equal(a.select("kitchen"),"kitchen");a.setMaterial("kitchen","oak");const state=a.exportState();const b=make();b.importState(state);
 assert.deepEqual(b.exportState(),state);assert.deepEqual(selected,["kitchen"]);assert.deepEqual(applied,[["kitchen","oak"],["kitchen","oak"]]);
});
test("unknown IDs and invalid state rejected before mutation",()=>{
 const applied=[];const a=createGlbSceneAdapter({objectIds:["kitchen"],applyMaterial:(...args)=>applied.push(args)});
 assert.throws(()=>a.select("missing"));assert.throws(()=>a.setMaterial("missing","oak"));
 assert.throws(()=>a.importState({version:1,materials:{kitchen:"oak",missing:"bad"}}));
 assert.deepEqual(applied,[]);
});
test("duplicate object IDs rejected",()=>assert.throws(()=>createGlbSceneAdapter({objectIds:["a","a"],applyMaterial(){}})));
