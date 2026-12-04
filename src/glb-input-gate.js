// Local, conservative GLB v2 structural intake for preview only.
// It performs no network access, rendering, metric calibration or authorization.
const MAX_BYTES = 50 * 1024 * 1024;
const MAX_JSON = 2 * 1024 * 1024;
const MAX_ITEMS = 10000;
const COMPONENT_BYTES = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4};
const ELEMENTS = {SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16};

function fail(message) { throw new Error('GLB intake rejected: ' + message); }
function boundedIndex(value, size, label) {
  if (!Number.isInteger(value) || value < 0 || value >= size) fail('invalid ' + label);
}
function boundedArray(value, label, {required=true}={}) {
  if (value === undefined && !required) return [];
  if (!Array.isArray(value) || value.length > MAX_ITEMS) fail('invalid ' + label);
  return value;
}
function natural(value, label, {zero=true}={}) {
  if (!Number.isSafeInteger(value) || value < (zero ? 0 : 1)) fail('invalid ' + label);
  return value;
}
function readBytes(input) {
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  if (ArrayBuffer.isView(input)) return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  fail('expected bytes');
}

export function inspectGlbBytes(input, {maxBytes=MAX_BYTES}={}) {
  const bytes = readBytes(input), length = bytes.byteLength;
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 20) fail('invalid size policy');
  if (length < 20 || length > maxBytes) fail('size outside preview limit');
  const view = new DataView(bytes.buffer, bytes.byteOffset, length);
  if (view.getUint32(0, true) !== 0x46546c67) fail('bad magic');
  if (view.getUint32(4, true) !== 2) fail('GLB v2 required');
  if (view.getUint32(8, true) !== length) fail('header length mismatch');
  let offset = 12;
  function chunk(expected) {
    if (offset + 8 > length) fail('truncated chunk');
    const size = view.getUint32(offset, true), kind = view.getUint32(offset + 4, true);
    offset += 8;
    if (kind !== expected || size % 4 !== 0 || size > length - offset) fail('invalid chunk');
    const start = offset;
    offset += size;
    return {size, data:bytes.subarray(start, offset)};
  }
  const jsonChunk = chunk(0x4e4f534a);
  if (!jsonChunk.size || jsonChunk.size > MAX_JSON) fail('JSON chunk exceeds preview limit');
  let doc;
  try {
    doc = JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(jsonChunk.data));
  } catch { fail('malformed JSON'); }
  if (!doc || typeof doc !== 'object' || Array.isArray(doc) || doc.asset?.version !== '2.0') fail('invalid glTF asset');
  if (boundedArray(doc.extensionsRequired, 'required extensions', {required:false}).length) fail('required extensions not yet supported');
  if (boundedArray(doc.extensionsUsed, 'used extensions', {required:false}).length) fail('extensions not yet supported for local preview');

  const bin = offset < length ? chunk(0x004e4942) : null;
  if (offset !== length) fail('extra or trailing chunks');
  const buffers = boundedArray(doc.buffers, 'buffers');
  if (buffers.length !== 1 || !bin || !bin.size) fail('one embedded binary buffer required');
  const buffer = buffers[0];
  if (!buffer || buffer.uri !== undefined) fail('external buffer URI disallowed');
  const payloadSize = natural(buffer.byteLength, 'buffer length', {zero:false});
  if (payloadSize > bin.size || bin.size - payloadSize > 3) fail('binary chunk mismatch');

  const views = boundedArray(doc.bufferViews, 'buffer views');
  for (const entry of views) {
    if (!entry || entry.buffer !== 0) fail('invalid buffer view binding');
    const start = natural(entry.byteOffset ?? 0, 'buffer view offset');
    const size = natural(entry.byteLength, 'buffer view length', {zero:false});
    if (start > payloadSize || size > payloadSize - start) fail('buffer view out of bounds');
  }
  const accessors = boundedArray(doc.accessors, 'accessors');
  for (const entry of accessors) {
    if (!entry || entry.sparse !== undefined) fail('sparse accessors unsupported');
    boundedIndex(entry.bufferView, views.length, 'accessor buffer view');
    if (!COMPONENT_BYTES[entry.componentType] || !ELEMENTS[entry.type]) fail('unsupported accessor format');
    const count = natural(entry.count, 'accessor count', {zero:false});
    if (count > 3000000) fail('accessor budget exceeded');
    const localOffset = natural(entry.byteOffset ?? 0, 'accessor offset');
    const spec = views[entry.bufferView];
    const width = COMPONENT_BYTES[entry.componentType] * ELEMENTS[entry.type];
    const stride = spec.byteStride ?? width;
    if (!Number.isSafeInteger(stride) || stride < width || stride % COMPONENT_BYTES[entry.componentType] !== 0) fail('invalid accessor stride');
    const needed = localOffset + (count - 1) * stride + width;
    if (!Number.isSafeInteger(needed) || needed > spec.byteLength) fail('accessor out of bounds');
  }
  for (const image of boundedArray(doc.images, 'images', {required:false})) {
    if (!image || image.uri !== undefined) fail('external or data image URI disallowed');
    boundedIndex(image.bufferView, views.length, 'embedded image view');
    if (typeof image.mimeType !== 'string' || !['image/png','image/jpeg','image/webp'].includes(image.mimeType)) fail('unsupported image MIME');
  }

  const meshes = boundedArray(doc.meshes, 'meshes');
  const nodes = boundedArray(doc.nodes, 'nodes');
  const scenes = boundedArray(doc.scenes, 'scenes');
  if (!meshes.length || !nodes.length || !scenes.length) fail('no displayable scene');
  for (const mesh of meshes) {
    const primitives = boundedArray(mesh?.primitives, 'mesh primitives');
    if (primitives.length !== 1) fail('one primitive per stable mesh required for preview');
    for (const primitive of primitives) {
      if ((primitive.mode ?? 4) !== 4) fail('only triangle primitives supported');
      if (!primitive.attributes || typeof primitive.attributes !== 'object') fail('mesh missing attributes');
      boundedIndex(primitive.attributes.POSITION, accessors.length, 'POSITION accessor');
      const position = accessors[primitive.attributes.POSITION];
      if (position.type !== 'VEC3' || position.componentType !== 5126) fail('POSITION must be float VEC3');
      if (primitive.indices !== undefined) boundedIndex(primitive.indices, accessors.length, 'index accessor');
      if (primitive.material !== undefined) boundedIndex(primitive.material, boundedArray(doc.materials, 'materials').length, 'material');
    }
  }
  const stableIds = new Set();
  for (const node of nodes) {
    if (!node || typeof node !== 'object') fail('invalid node');
    for (const child of boundedArray(node.children, 'node children', {required:false})) boundedIndex(child, nodes.length, 'child node');
    if (node.mesh !== undefined) {
      boundedIndex(node.mesh, meshes.length, 'mesh index');
      const id = node.extras?.spatialId ?? node.name;
      if (typeof id !== 'string' || !id.trim() || stableIds.has(id)) fail('missing or duplicate stable mesh ID');
      stableIds.add(id);
    }
  }
  if (!stableIds.size) fail('no stable mesh IDs');
  for (const scene of scenes) {
    for (const root of boundedArray(scene?.nodes, 'scene roots')) boundedIndex(root, nodes.length, 'root node');
  }
  const sceneIndex = doc.scene ?? 0;
  boundedIndex(sceneIndex, scenes.length, 'default scene');
  // Avoid cycles/shared children and require an actual selectable mesh in the default scene.
  const parents = new Uint16Array(nodes.length);
  for (const node of nodes) for (const child of node.children ?? []) {
    if (++parents[child] > 1) fail('shared child node unsupported');
  }
  const seen = new Set(), pending = [...scenes[sceneIndex].nodes];
  let visibleMeshNodes = 0;
  while (pending.length) {
    const id = pending.pop();
    if (seen.has(id)) fail('cyclic or duplicate scene node');
    seen.add(id);
    if (nodes[id].mesh !== undefined) visibleMeshNodes++;
    pending.push(...(nodes[id].children ?? []));
  }
  if (!visibleMeshNodes) fail('default scene has no selectable mesh');
  return Object.freeze({status:'PREVIEW_ONLY', meshCount:meshes.length, selectableMeshNodes:visibleMeshNodes, byteLength:length});
}

export async function inspectLocalGlb(file, options={}) {
  const maxBytes = options.maxBytes ?? MAX_BYTES;
  if (!file || typeof file.arrayBuffer !== 'function' || !Number.isSafeInteger(file.size)) fail('local file required');
  if (file.size < 20 || file.size > maxBytes) fail('size outside preview limit');
  return inspectGlbBytes(await file.arrayBuffer(), options);
}
