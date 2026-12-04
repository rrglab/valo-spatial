export const MODES = Object.freeze({ EXPLORE:"explore", FAKE:"fake", PLAN:"plan", REAL:"real" });
export function createScene({id,kind,objects=[]}) {
  if (!id || !kind || !Array.isArray(objects)) throw Error("Invalid scene");
  const ids = objects.map(x=>x.id);
  if (ids.some(x=>!x) || new Set(ids).size!==ids.length) throw Error("Duplicate/invalid object");
  return {id,kind,objects:structuredClone(objects)};
}
export function objectAt(scene,id) { return scene.objects.find(x=>x.id===id) ?? null; }
export function createCart(mode=MODES.FAKE) {
  if (!Object.values(MODES).includes(mode)) throw Error("Invalid mode");
  return {mode,lines:[]};
}
export function addToCart(cart,product,quantity=1) {
  if (!product?.id || !Number.isInteger(quantity) || quantity<1 || !Number.isFinite(product.price) || product.price<0) throw Error("Invalid product/quantity");
  const lines=cart.lines.filter(x=>x.id!==product.id);
  const old=cart.lines.find(x=>x.id===product.id);
  return {...cart,lines:[...lines,{id:product.id,name:product.name,price:product.price,quantity:(old?.quantity??0)+quantity}]};
}
export function total(cart){return Math.round(cart.lines.reduce((n,l)=>n+l.price*l.quantity,0)*100)/100;}
export function requestAction(cart,action,{approved=false,provider=null}={}) {
  if (cart.mode!==MODES.REAL) return {status:"SIMULATION_ONLY",effect:false,orderId:null};
  if (action!=="checkout") return {status:"UNSUPPORTED",effect:false};
  if (!approved) return {status:"APPROVAL_REQUIRED",effect:false};
  if (!provider?.checkout) return {status:"NO_ORDER_PROVIDER",effect:false};
  return {status:"REQUIRES_EXTERNAL_AUTHORIZED_GATEWAY",effect:false};
}
export function capabilities(kind) {
  const shared=["scene","hotspots","annotations"];
  return [...shared,...(kind==="construction"?["tasks","documents"]:kind==="retail"?["catalog","fake-cart","shopping-plan"]:[])];
}
