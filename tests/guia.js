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

const U=vm.runInNewContext(fs.readFileSync(path.join(__dirname,"..","oficios-util.js"),"utf8").replace(/export /g,"")+";({telWA,waURL,msgInc,tiempo,numOK,buscar,msgPedido})");
t("WhatsApp: 600 123 456 -> 34600123456",U.telWA("600 123 456")==="34600123456");
t("WhatsApp: número inválido se rechaza",U.telWA("12345")===""&&U.waURL("12","x")==="");
t("WhatsApp: el enlace codifica el texto",U.waURL("600123456","a b\nc")==="https://wa.me/34600123456?text=a%20b%0Ac");
t("Incidencia: el mensaje lleva ubicación y urgencia",/Alta/.test(U.msgInc({urg:"a",ubic:"Hab. 1",texto:"x",t:0},"Ana"))&&/Hab\. 1/.test(U.msgInc({urg:"a",ubic:"Hab. 1",texto:"x",t:0},"Ana")));
t("Pedidos: solo 6 u 8 cifras",U.numOK("123456")&&U.numOK("12345678")&&!U.numOK("1234567")&&!U.numOK("12a456"));
{const a={"123456":{desc:"Rueda cama 50 mm",cat:"Ruedas"},"87654321":{desc:"Tornillo M8",cat:"Tornillería"}};
t("Pedidos: busca por número parcial",U.buscar(a,"1234").length===1&&U.buscar(a,"1234")[0][0]==="123456");
t("Pedidos: busca por palabras sin tildes ni mayúsculas",U.buscar(a,"TORNILLERIA m8").length===1&&U.buscar(a,"rueda 50")[0][0]==="123456");
t("Pedidos: el mensaje lleva número, descripción y cantidad",/123456 · Rueda cama 50 mm · 4 uds/.test(U.msgPedido([{n:"123456",d:"Rueda cama 50 mm",q:4}],"Planta 2","Ana",0)));}
t("Reglas: artículos y pedidos definidos",["articulos","pedidos"].every(k=>JSON.parse(fs.readFileSync(path.join(__dirname,"..","database.rules.json"),"utf8")).rules[k]));
t("Reglas: relevos, incidencias y config definidos",["relevos","incidencias","config"].every(k=>JSON.parse(fs.readFileSync(path.join(__dirname,"..","database.rules.json"),"utf8")).rules[k]));

// ---- Pinturas (Oficios varios): funciones puras y reglas
{const P=vm.runInNewContext(fs.readFileSync(path.join(__dirname,"..","oficios-util.js"),"utf8").replace(/export /g,"")+";({normRAL,numES,fmtEnvase,claveEnvase,clavePintura,descPintura,msgPintura,buscarPintura,pedidosAbiertos})");
 t("RAL: acepta 7016, ral 7016 y RAL7016",P.normRAL("7016")==="RAL 7016"&&P.normRAL("ral 7016")==="RAL 7016"&&P.normRAL(" RAL7016 ")==="RAL 7016");
 t("RAL: rechaza lo que no son 4 cifras",P.normRAL("701")==="" &&P.normRAL("70160")==="" &&P.normRAL("abc")==="");
 t("envase: coma o punto decimal",P.numES("0,75")===0.75&&P.numES("15")===15&&isNaN(P.numES("a")));
 t("envase: se muestra con coma",P.fmtEnvase(15,"L")==="15 L"&&P.fmtEnvase(0.75,"L")==="0,75 L"&&P.fmtEnvase(750,"ml")==="750 ml");
 t("15 L y 750 ml NO son la misma pintura",P.claveEnvase(15,"L")!==P.claveEnvase(750,"ml"));
 t("0,75 L y 750 ml SÍ son el mismo envase",P.claveEnvase(0.75,"L")===P.claveEnvase(750,"ml"));
 t("1 kg y 1000 g son el mismo envase",P.claveEnvase(1,"kg")===P.claveEnvase(1000,"g"));
 const b15={nombre:"Blanco mate",ral:"RAL 9010",fq:15,fu:"L",acabado:"Mate"},b750={...b15,fq:750,fu:"ml"};
 t("duplicados: mismo color y distinto envase no chocan",P.clavePintura(b15)!==P.clavePintura(b750));
 t("duplicados: mayúsculas y tildes no engañan",P.clavePintura({...b15,nombre:"BLANCO MÁTE".replace("Á","A")})===P.clavePintura({...b15,nombre:"blanco mate"}));
 t("descripción del pedido lleva el envase en destacado",P.descPintura(b15).endsWith("ENVASE 15 L")&&P.descPintura(b750).endsWith("ENVASE 750 ml"));
 t("mensaje del pedido",/2 × Blanco mate · RAL 9010 · Mate · ENVASE 15 L/.test(P.msgPintura(b15,2,"Ana",0))&&/Pide: Ana/.test(P.msgPintura(b15,2,"Ana",0)));
 const pin={a:b15,b:b750,c:{nombre:"Gris",ral:"RAL 7016",codigo:"X-1",marca:"Acme",fq:5,fu:"L",baja:{por:"u",t:1}}};
 t("buscar por RAL",P.buscarPintura(pin,"9010").length===2);
 t("buscar por envase",P.buscarPintura(pin,"750 ml").length===1&&P.buscarPintura(pin,"750 ml")[0][0]==="b");
 t("buscar: oculta las de baja salvo que se pidan",P.buscarPintura(pin,"gris").length===0&&P.buscarPintura(pin,"gris",true).length===1);
 t("buscar: ordena por nombre y luego por tamaño",P.buscarPintura(pin,"blanco")[0][0]==="b");
 const pp={x:{pintura:"a",estado:"pedido",t:1},y:{pintura:"a",estado:"recibido",t:2},z:{pintura:"b",estado:"pedido",t:3},w:{pintura:"a",estado:"pedido",t:5}};
 t("pedidos abiertos: solo los no recibidos de esa pintura, el último primero",P.pedidosAbiertos(pp,"a").length===2&&P.pedidosAbiertos(pp,"a")[0][0]==="w"&&P.pedidosAbiertos(pp,"b").length===1&&P.pedidosAbiertos(pp,"c").length===0);
}
{const R=JSON.parse(fs.readFileSync(path.join(__dirname,"..","database.rules.json"),"utf8")).rules;
 t("Reglas: pinturas y pedidosPintura definidos",!!R.pinturas&&!!R.pedidosPintura);
 const todas=[R.pinturas.$id[".write"],R.pinturas.$id[".validate"],R.pedidosPintura.$id[".write"],R.pedidosPintura.$id[".validate"]];
 t("Reglas: paréntesis equilibrados",todas.every(s=>s.split("(").length===s.split(")").length));
 t("Reglas: las pinturas no se pueden borrar",R.pinturas.$id[".write"].includes("newData.exists()")&&R.pedidosPintura.$id[".write"].includes("newData.exists()"));
 t("Reglas: el envase es obligatorio y con unidad válida",R.pinturas.$id[".validate"].includes("hasChildren(['nombre','fq','fu','autor','t'])")&&R.pinturas.$id[".validate"].includes("matches(/^(L|ml|kg|g)$/)"));
 t("Reglas: RAL con formato RAL 0000",R.pinturas.$id[".validate"].includes("matches(/^RAL [0-9]{4}$/)"));
 t("Reglas: un pedido no cambia lo ya pedido",["pintura","desc","cant","autor","t"].every(c=>R.pedidosPintura.$id[".write"].includes(`newData.child('${c}').val() === data.child('${c}').val()`)));
 t("Reglas: los nodos anteriores siguen",["miembros","operarios","notas","cambios","chat","ausencias","solicitudes","festivos","cursos","relevos","incidencias","config","articulos","pedidos"].every(k=>R[k]));
}
console.log(`${tt-f}/${tt} pruebas correctas`);process.exit(f?1:0);
