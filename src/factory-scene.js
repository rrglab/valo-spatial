import {createScene} from './core.js';

const demoOperations = [
  {id:'receive',name:'Varemottak',details:'Registrering og kontroll av innkommende varer.',x:20,y:50,manualMinutes:180,savedMinutes:82,steps:['Motta leveranse','Les fraktbrev','Sammenlign bestilling og kolli','Kontroller avvik','Registrer varelinjer','Oppdater lagerstatus'],proposal:'Dokumenttolking, skanning og avviksprioritering.'},
  {id:'pick',name:'Plukksone',details:'Lokalisering, plukking og bekreftelse av ordrelinjer.',x:50,y:40,manualMinutes:260,savedMinutes:72,steps:['Motta plukkliste','Optimaliser plukkrute','Finn hylleplass','Identifiser vare','Plukk antall','Bekreft beholdning'],proposal:'Ruteoptimalisering og maskinsynassistert plukk.'},
  {id:'pack',name:'Pakking',details:'Kvalitetskontroll, emballasje og klargjøring.',x:78,y:58,manualMinutes:210,savedMinutes:61,steps:['Motta plukket ordre','Verifiser artikler','Velg emballasje','Pakk og vei','Generer etikett','Klargjør transport'],proposal:'Pakkevalg, vektsjekk og automatisk etikettproduksjon.'}
];

export function createFactoryScene({id='factory-warehouse-demo',operations=demoOperations}={}) {
  if(!Array.isArray(operations)) throw Error('Operations must be an array');
  const objects=operations.map(op=>{
    if(typeof op.id!=='string'||!op.id.trim()||!Array.isArray(op.steps)||!op.steps.length||!op.steps.every(s=>typeof s==='string'&&s.trim())) throw Error('Invalid operation identity/steps');
    if(!Number.isFinite(op.manualMinutes)||!Number.isFinite(op.savedMinutes)||op.manualMinutes<0||op.savedMinutes<0||op.savedMinutes>op.manualMinutes) throw Error('Invalid simulation estimates');
    if(!Number.isFinite(op.x)||!Number.isFinite(op.y)||op.x<0||op.x>100||op.y<0||op.y>100) throw Error('Invalid hotspot coordinates');
    return {...op,type:'operation',operationId:op.id,steps:[...op.steps]};
  });
  return createScene({id,kind:'factory',objects});
}

export function simulateOperation(scene,operationId){
  const op=scene?.kind==='factory'&&scene.objects.find(x=>x.operationId===operationId);
  if(!op) throw Error('Unknown factory operation');
  return Object.freeze({status:'SIMULATION_ONLY',effect:false,operationId,baselineMinutes:op.manualMinutes,alternativeMinutes:op.manualMinutes-op.savedMinutes,savedMinutes:op.savedMinutes,source:'ILLUSTRATIVE_SYNTHETIC'});
}

export function fromFactoryExport(payload){
  if(!payload || payload.schemaVersion!=='valo.factory.spatial.v1' || typeof payload.sourceId!=='string' || !payload.sourceId.trim() || !Array.isArray(payload.operations) || payload.operations.length>200) throw Error('Invalid Factory export envelope');
  const observedAt=Date.parse(payload.observedAt);
  if(typeof payload.observedAt!=='string'||!Number.isFinite(observedAt)||!payload.observedAt.endsWith('Z')) throw Error('Invalid observation timestamp');
  const operations=payload.operations.map((item,i)=>{
    if(!item||typeof item.operationId!=='string'||!item.operationId.trim()||typeof item.name!=='string'||!item.name.trim()||typeof item.details!=='string'||typeof item.proposal!=='string')throw Error('Invalid Factory operation');
    return {id:item.operationId,name:item.name,details:item.details,proposal:item.proposal,x:item.x??20+(i%4)*19,y:item.y??25+Math.floor(i/4)*15,steps:item.steps,manualMinutes:item.manualMinutes,savedMinutes:item.savedMinutes};
  });
  return {...createFactoryScene({id:payload.sceneId||'factory-import',operations}),provenance:{sourceId:payload.sourceId,observedAt:payload.observedAt,standing:'SOURCE_ASSERTED_UNVERIFIED'}};
}

export const factory=createFactoryScene();
