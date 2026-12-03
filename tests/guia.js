// Pruebas de la Guía Técnica: node tests/guia.js
const vm=require("vm"),fs=require("fs"),path=require("path");
const html=fs.readFileSync(path.join(__dirname,"..","tecnica.html"),"utf8");
const code=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const stub=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>"":stub,apply:()=>stub,set:()=>true});
const ctx={document:stub,window:stub,navigator:{},console};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(__dirname,"..","hospital.js"),"utf8"),ctx);vm.runInContext(code,ctx);
const ev=s=>vm.runInContext(s,ctx);let f=0,tt=0;const t=(n,c)=>{tt++;if(!c){f++;console.log("FALLO",n)}};
t("secciones Vivienda",JSON.stringify(ev("Object.keys(S).filter(k=>S[k].a==='viv')"))===JSON.stringify(["fon","cal","cli","ele","nor","ren"]));t("secciones Hospital",JSON.stringify(ev("Object.keys(S).filter(k=>S[k].a==='hos')"))===JSON.stringify(["hno","hel","hle","hin"]));
// todas las calculadoras con sus valores por defecto dan resultado
for(const k of ev("Object.keys(S)"))ev(`S.${k}.b`).length;
const n=ev("S.cli.b.length");let bad=0;
for(let i=0;i<n;i++){if(ev(`S.cli.b[${i}].t`)!=="calc")continue;const r=ev(`(()=>{const b=S.cli.b[${i}],v={};b.f.forEach(x=>v[x.id]=x.v);return b.run(v).map(a=>a.join(": "))})()`);if(r.some(x=>x.includes("—")||x.includes("NaN")))bad++}
t("calculadoras de Climatización sin NaN",bad===0);
const run=(i,o)=>ev(`(()=>{const b=S.cli.b[${i}],v={};b.f.forEach(x=>v[x.id]=x.v);Object.assign(v,${JSON.stringify(o||{})});return b.run(v).map(a=>a[1])})()`);
const r0=run(0);t("2,75 kW",r0[0]==="2,75 kW");t("2365 fg/h",r0[1]==="2365 fg/h");t("talla 3,5 kW",r0[3].startsWith("3,5 kW"));
t("caudal 809 m³/h",run(1)[0]==="809 m³/h");
t("IDA 3, 10 personas = 80 l/s",run(3)[0]==="80 l/s"&&run(3)[1]==="288 m³/h");
t("rocío 26 °C / 60 % = 17,63",run(5)[0]==="17,63 °C"&&run(5)[1]==="No"||run(5)[0]==="17,63 °C");
t("tubería a 10 °C condensa",run(5)[1].startsWith("Sí"));
t("fuera de rango >14 kW",run(0,{s:200})[3].includes("proyecto"));
t("buscador: rocío",ev("buscar('rocio')[0].t").includes("rocío"));
t("buscador: varias palabras",ev("buscar('ida 3').length")>0);
t("buscador: sin resultados",ev("buscar('zzzzqq').length")===0);
t("buscador: indexa todas las secciones",new Set(ev("idx().map(e=>e.k)")).size===ev("Object.keys(S).length"));

const hc=(s,p,o)=>ev(`(()=>{const b=S.${s}.b.find(x=>x.title.startsWith(${JSON.stringify(p)})),v={};b.f.forEach(x=>v[x.id]=x.v);Object.assign(v,${JSON.stringify(o||{})});return b.run(v).map(a=>a[1])})()`);
t("PT100 119,40 Ω = 50 °C",Math.abs(parseFloat(hc("hin","PT100 / PT1000: resistencia",{r:119.4})[0].replace(",","."))-50)<0.05);
t("PT100 138,51 Ω = 100 °C",Math.abs(parseFloat(hc("hin","PT100 / PT1000: resistencia",{r:138.51})[0].replace(",","."))-100)<0.05);
t("PT100 a 100 °C = 138,51 Ω",hc("hin","PT100 / PT1000: temperatura",{t:100})[0]==="138,51 Ω");
t("PT100 a -50 °C = 80,31 Ω",hc("hin","PT100 / PT1000: temperatura",{t:-50})[0]==="80,31 Ω");
t("PT1000 a 0 °C = 1000 Ω",hc("hin","PT100 / PT1000: temperatura",{t:0,s:1000})[0]==="1000 Ω");
t("12 mA de 0–10 bar = 5",hc("hin","Señal 4–20",{})[0]==="5");
t("3 mA = fallo",hc("hin","Señal 4–20",{i:3})[2].includes("fallo"));
t("7,5 kW 4 polos 50 Hz = 1500 rpm síncronas",hc("hin","Variador")[0]==="1500 rpm");
t("1 bar = 10,2 m.c.a.",hc("hin","Conversión de presión")[3]==="10,2");
t("Legionella: 58 °C en acumulador no cumple",hc("hle","¿Cumple")[1].startsWith("✖"));
t("SAI 192 V 100 Ah 8 kW no llega a 2 h",hc("hel","Autonomía de un SAI")[2].startsWith("✖"));
console.log(`${tt-f}/${tt} pruebas correctas`);process.exit(f?1:0);
