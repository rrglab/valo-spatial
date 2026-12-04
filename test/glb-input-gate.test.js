import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectGlbBytes, inspectLocalGlb} from '../src/glb-input-gate.js';

function fixture(changes=()=>{}) {
  const gltf = {
    asset:{version:'2.0'},
    buffers:[{byteLength:36}],
    bufferViews:[{buffer:0,byteOffset:0,byteLength:36}],
    accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3'}],
    meshes:[{name:'mesh',primitives:[{attributes:{POSITION:0}}]}],
    nodes:[{name:'room-1',mesh:0}],
    scenes:[{nodes:[0]}],
    scene:0
  };
  changes(gltf);
  const json = Buffer.from(JSON.stringify(gltf));
  const jsonPad = (4 - json.length % 4) % 4;
  const bin = Buffer.alloc(36);
  const length = 12 + 8 + json.length + jsonPad + 8 + bin.length;
  const output = Buffer.alloc(length);
  output.writeUInt32LE(0x46546c67,0);
  output.writeUInt32LE(2,4);
  output.writeUInt32LE(length,8);
  output.writeUInt32LE(json.length+jsonPad,12);
  output.writeUInt32LE(0x4e4f534a,16);
  json.copy(output,20);
  output.fill(0x20,20+json.length,20+json.length+jsonPad);
  const next = 20+json.length+jsonPad;
  output.writeUInt32LE(bin.length,next);
  output.writeUInt32LE(0x004e4942,next+4);
  bin.copy(output,next+8);
  return output;
}

test('self-contained triangle GLB is only eligible for local preview',()=>{
  const result=inspectGlbBytes(fixture());
  assert.deepEqual(result,{status:'PREVIEW_ONLY',meshCount:1,selectableMeshNodes:1,byteLength:fixture().length});
  assert.equal(Object.isFrozen(result),true);
});

test('header, declared size, version and unexpected chunks fail closed',()=>{
  const magic=fixture();magic.writeUInt32LE(0,0);
  assert.throws(()=>inspectGlbBytes(magic),/bad magic/);
  const version=fixture();version.writeUInt32LE(1,4);
  assert.throws(()=>inspectGlbBytes(version),/v2 required/);
  const mismatch=fixture();mismatch.writeUInt32LE(40,8);
  assert.throws(()=>inspectGlbBytes(mismatch),/length mismatch/);
  const extra=Buffer.concat([fixture(),Buffer.alloc(8)]);extra.writeUInt32LE(extra.length,8);
  assert.throws(()=>inspectGlbBytes(extra),/invalid chunk|extra or trailing/);
});

test('external resources and required extensions cannot escape into network loaders',()=>{
  assert.throws(()=>inspectGlbBytes(fixture(g=>g.buffers[0].uri='https://host.invalid/mesh.bin')),/external buffer URI/);
  assert.throws(()=>inspectGlbBytes(fixture(g=>g.images=[{uri:'https://host.invalid/image.png'}])),/image URI/);
  assert.throws(()=>inspectGlbBytes(fixture(g=>g.extensionsRequired=['KHR_draco_mesh_compression'])),/required extensions/);
  assert.throws(()=>inspectGlbBytes(fixture(g=>g.extensionsUsed=['KHR_texture_transform'])),/extensions not yet supported/);
});

test('mesh indices, buffer ranges and stable object IDs must match loader expectations',()=>{
  assert.throws(()=>inspectGlbBytes(fixture(g=>g.bufferViews[0].byteLength=1000)),/out of bounds/);
  assert.throws(()=>inspectGlbBytes(fixture(g=>g.accessors[0].count=4)),/accessor out of bounds/);
  assert.throws(()=>inspectGlbBytes(fixture(g=>g.nodes[0].children=[0])),/cyclic or duplicate/);
  assert.throws(()=>inspectGlbBytes(fixture(g=>g.scenes[0].nodes=[])),/default scene has no selectable mesh/);
  assert.throws(()=>inspectGlbBytes(fixture(g=>g.meshes[0].primitives[0].attributes.POSITION=3)),/POSITION accessor/);
  assert.throws(()=>inspectGlbBytes(fixture(g=>g.nodes[0].name='')),/stable mesh ID/);
  assert.throws(()=>inspectGlbBytes(fixture(g=>g.nodes.push({name:'room-1',mesh:0}))),/duplicate stable mesh ID/);
  assert.throws(()=>inspectGlbBytes(fixture(g=>g.meshes[0].primitives[0].mode=1)),/triangle primitives/);
  assert.throws(()=>inspectGlbBytes(fixture(g=>g.meshes[0].primitives.push(g.meshes[0].primitives[0]))),/one primitive per stable mesh/);
});

test('size limit checks happen before touching local file bytes',async()=>{
  let reads=0;
  await assert.rejects(inspectLocalGlb({size:60*1024*1024,arrayBuffer(){reads++;return new ArrayBuffer(0);}}),/size outside preview limit/);
  assert.equal(reads,0);
  const glb=fixture();
  const result=await inspectLocalGlb({size:glb.length,async arrayBuffer(){reads++;return glb;}});
  assert.equal(result.status,'PREVIEW_ONLY');
  assert.equal(reads,1);
});

test('truncated input and non-bytes are rejected',()=>{
  assert.throws(()=>inspectGlbBytes(Buffer.alloc(3)),/size outside preview limit/);
  assert.throws(()=>inspectGlbBytes('not bytes'),/expected bytes/);
});
