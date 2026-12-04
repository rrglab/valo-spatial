import {createScene} from "./core.js";
export const construction=createScene({id:"construction-demo",kind:"construction",objects:[
{id:"entrance",name:"Inngangsparti",x:25,y:56,details:"Avklar fasademateriale og dørvalg.",type:"task"},
{id:"floor",name:"Gulvhøyde",x:58,y:62,details:"Eksisterende gulvhøyde og ønsket visualisering må bekreftes.",type:"task"},
{id:"window",name:"Vindusplassering",x:78,y:33,details:"Kontroller tegninger og åpning mot eksisterende bygg.",type:"task"}]});
export const retail=createScene({id:"grocery-demo",kind:"retail",objects:[
{id:"milk",name:"Melk",x:22,y:35,details:"Testvare – ikke reell pris/lager.",price:24.9,type:"product"},
{id:"bread",name:"Brød",x:46,y:64,details:"Testvare – ikke reell pris/lager.",price:39.9,type:"product"},
{id:"eggs",name:"Egg",x:73,y:42,details:"Testvare – ikke reell pris/lager.",price:44.9,type:"product"}]});
