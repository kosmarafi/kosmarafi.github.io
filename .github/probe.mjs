import { chromium } from "playwright";import fs from "fs";
const src=fs.readFileSync("index.html","utf8");
const fx=src.match(/var XJ=null;function xjLoad[\s\S]*?\n async function dlXlsx[\s\S]*?catch\(e\)\{toast\(fe\(e\)\)\}\}/)||src.match(/var XJ=null;[\s\S]*?catch\(e\)\{toast\(fe\(e\)\)\}\}/);
const b=await chromium.launch();const ctx=await b.newContext({acceptDownloads:true});const pg=await ctx.newPage();
await pg.goto("http://127.0.0.1:8080/",{waitUntil:"domcontentloaded"});await pg.waitForTimeout(3000);
const dl=pg.waitForEvent("download",{timeout:60000});
await pg.evaluate((code)=>{window.S={addr:"0xFB6db00f8Dc3909C11aE836e7D8d249869d4a154",net:"eth",rows:[
{d:"2026-12-13 14:17:23",red:"Ethereum",ty:"token",h:"0xef56d36c9894eb0f64b66036c0196d5742e470e879fc3bc647bb530c6b2793d9",est:"ok",dir:"entrada",imp:1.373814,act:"USDC",fee:"",cp:"0x64cdAA89629fe003eAa31B480d8b63372D109A53"},
{d:"2026-12-13 14:15:47",red:"Ethereum",ty:"tx",h:"0xb4d9a5db371341ffd365951c8be114d18dc1d2fd93be7f520f0222c59ae23b66",est:"ok",dir:"salida",imp:-0.0011,act:"ETH",fee:0.00002415,cp:"0x593E6a3715c679D598690DAFb5C6e029eb6625C7"},
{d:"2026-12-13 14:11:59",red:"Ethereum",ty:"tx",h:"0xa1ca296f9821decff0a8690f65a1193d549ca5297580282da7faee05ae3f0bdc",est:"ok",dir:"entrada",imp:0.000727864,act:"ETH",fee:"",cp:"0x3940E6A962e2712890554d6222996C94Ffa505b7"},
{d:"2026-12-13 13:55:23",red:"Ethereum",ty:"tx",h:"0x42a4cbaf80e19f2b39939e50f451ff0700b610daf919d9a1d0bb3c82109ca57a",est:"ok",dir:"entrada",imp:0.001454481,act:"ETH",fee:"",cp:"0x3940E6A962e2712890554d6222996C94Ffa505b7"}]};
window.toast=function(m){console.log("TOAST",m)};window.iso=function(d){return new Date(d).toISOString()};window.hRange=function(){return{f:new Date("2026-12-12"),t:new Date("2026-12-13")}};window.sh=function(h){return h.slice(0,6)+"…"+h.slice(-4)};window.fe=function(e){return e.message};
eval(code+";window.__x=dlXlsx;");window.__x();},fx[0]);
const d=await dl;const p=await d.path();console.log("XLSX "+fs.readFileSync(p).toString("base64"));await b.close();
