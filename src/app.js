import {MODES,createCart,addToCart,total,requestAction,capabilities} from "./core.js";
import {construction,retail} from "./scenes.js";
let current=construction,selected=null,cart=createCart();
const el=id=>document.getElementById(id);
function render(){
el("scene").className="scene "+(current.kind==="retail"?"retail":"");
el("scene").replaceChildren();
current.objects.forEach((object,i)=>{const b=document.createElement("button");b.className="hotspot";b.style.left=object.x+"%";b.style.top=object.y+"%";b.textContent=String(i+1);b.setAttribute("aria-label",object.name);b.onclick=()=>select(object);el("scene").append(b)});
el("sceneLabel").textContent="Scene: "+current.id+" · Moduler: "+capabilities(current.kind).join(", ");
el("retailControls").hidden=current.kind!=="retail";el("constructionControls").hidden=current.kind!=="construction";
el("panelTitle").textContent="Velg et punkt";el("details").textContent="Klikk på et punkt i scenen.";selected=null;el("add").disabled=true;renderCart();
}
function select(object){selected=object;el("panelTitle").textContent=object.name;el("details").textContent=object.details;el("add").disabled=object.type!=="product" || ![MODES.FAKE,MODES.PLAN].includes(cart.mode);}
function renderCart(){el("cart").replaceChildren();cart.lines.forEach(line=>{const li=document.createElement("li");li.textContent=line.quantity+" × "+line.name+" · "+(line.price*line.quantity).toFixed(2)+" kr";el("cart").append(li)});el("sum").textContent="Sum: "+total(cart).toFixed(2)+" kr (fiktivt)";}
el("construction").onclick=()=>{current=construction;render()};
el("retail").onclick=()=>{current=retail;cart=createCart();render()};
el("mode").onchange=()=>{cart=createCart(el("mode").value);el("result").textContent="Modus endret. Ingen ekstern effekt.";renderCart();if(selected)select(selected)};
el("add").onclick=()=>{if(selected?.type==="product" && [MODES.FAKE,MODES.PLAN].includes(cart.mode)){cart=addToCart(cart,selected);renderCart()}};
el("checkout").onclick=()=>{const r=requestAction(cart,"checkout",{approved:true});el("result").textContent="Resultat: "+r.status+" · Ingen ordre eller betaling utført."};
render();
