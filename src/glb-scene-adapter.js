// Renderer-neutral GLB object state. The actual GLB loader lives in the optional browser adapter.
const clone = value => structuredClone(value);
export function createGlbSceneAdapter({objectIds, applyMaterial, onSelect}={}) {
  if (!Array.isArray(objectIds) || objectIds.some(id=>typeof id!=="string"||!id) || new Set(objectIds).size!==objectIds.length) throw Error("Invalid object IDs");
  if (typeof applyMaterial!=="function") throw Error("Material callback required");
  const ids=new Set(objectIds), materials=new Map();
  const assertId=id=>{if(!ids.has(id))throw Error("Unknown object ID");};
  return {
    select(id){assertId(id);onSelect?.(id);return id;},
    setMaterial(id,material){assertId(id);if(typeof material!=="string"||!material.trim())throw Error("Invalid material");applyMaterial(id,material);materials.set(id,material);},
    exportState(){return clone({version:1,materials:Object.fromEntries([...materials].sort(([a],[b])=>a.localeCompare(b)))});},
    importState(state){
      if(state?.version!==1 || !state.materials || typeof state.materials!=="object" || Array.isArray(state.materials))throw Error("Invalid scene state");
      const entries=Object.entries(state.materials);
      for(const [id,material] of entries){assertId(id);if(typeof material!=="string"||!material.trim())throw Error("Invalid material");}
      // Validate every entry before applying any change.
      for(const [id,material] of entries)applyMaterial(id,material);
      materials.clear();for(const [id,material] of entries)materials.set(id,material);
    }
  };
}
