import test from "node:test";import assert from "node:assert/strict";
import {createScene,createCart,addToCart,total,requestAction,MODES,capabilities} from "../src/core.js";
test("scene identifiers are unique",()=>{assert.throws(()=>createScene({id:"x",kind:"retail",objects:[{id:"a"},{id:"a"}]}));});
test("fake shopping never creates effects even if approved",()=>{const c=addToCart(createCart(MODES.FAKE),{id:"a",name:"A",price:12.5});assert.equal(total(c),12.5);assert.deepEqual(requestAction(c,"checkout",{approved:true,provider:{checkout(){throw Error("MUST NOT CALL")}}}),{status:"SIMULATION_ONLY",effect:false,orderId:null});});
test("real mode cannot bypass gateway",()=>{const c=createCart(MODES.REAL);assert.equal(requestAction(c,"checkout",{approved:true,provider:{checkout(){throw Error("MUST NOT CALL")}}}).status,"REQUIRES_EXTERNAL_AUTHORIZED_GATEWAY");assert.equal(requestAction(c,"checkout").status,"APPROVAL_REQUIRED");});
test("construction and retail have isolated capabilities",()=>{assert.ok(capabilities("construction").includes("tasks"));assert.ok(!capabilities("construction").includes("fake-cart"));assert.ok(capabilities("retail").includes("fake-cart"));});
test("invalid quantity is rejected",()=>{assert.throws(()=>addToCart(createCart(),{id:"x",price:3},-1));});
