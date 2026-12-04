import test from "node:test";
import assert from "node:assert/strict";
import {evaluateRenderer,sceneObjectMapping,REQUIREMENTS} from "../src/renderer-evaluation.js";
test("unverified renderer cannot be qualified",()=>{const result=evaluateRenderer("tramline");assert.equal(result.qualified,false);assert.deepEqual(result.missing,REQUIREMENTS);});
test("all evidence is needed for qualification",()=>{const evidence=Object.fromEntries(REQUIREMENTS.map(k=>[k,true]));assert.equal(evaluateRenderer("three",evidence).qualified,true);evidence["stable-object-ids"]=false;assert.equal(evaluateRenderer("three",evidence).qualified,false);});
test("unknown renderer rejected",()=>assert.throws(()=>evaluateRenderer("missing")));
test("object mapping reports missing scene IDs",()=>assert.deepEqual(sceneObjectMapping({objects:[{id:"room-a"},{id:"room-b"}]},["room-a"]),{mapped:["room-a"],unmapped:["room-b"]}));
