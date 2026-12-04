// Read-only evaluation of replaceable rendering backends. No external runtime is imported.
export const RENDERERS = Object.freeze({
  schematic: {id:"schematic",supports:["rooms","selection","photos"],requiresExternalRuntime:false},
  three: {id:"three",supports:["rooms","selection","photos","camera"],requiresExternalRuntime:true},
  tramline: {id:"tramline",supports:["procedural-world","lod","streaming","deterministic-seed"],requiresExternalRuntime:true}
});
export const REQUIREMENTS = Object.freeze(["imported-property-model","stable-object-ids","object-selection","material-override","scene-state-export","scene-state-import"]);
export function evaluateRenderer(id, evidence={}) {
  if (!Object.hasOwn(RENDERERS,id)) throw new Error("Unknown renderer");
  const checks=Object.fromEntries(REQUIREMENTS.map(key=>[key,evidence[key]===true]));
  return {renderer:id,checks,missing:REQUIREMENTS.filter(key=>!checks[key]),qualified:REQUIREMENTS.every(key=>checks[key])};
}
export function sceneObjectMapping(scene, externalIds) {
  if(!scene || !Array.isArray(scene.objects) || !Array.isArray(externalIds)) throw new Error("Invalid mapping input");
  const ids=new Set(externalIds);
  return {mapped:scene.objects.filter(x=>ids.has(x.id)).map(x=>x.id),unmapped:scene.objects.filter(x=>!ids.has(x.id)).map(x=>x.id)};
}
