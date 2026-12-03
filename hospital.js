// Guía Técnica · bloque HOSPITAL. Solo valores leídos en texto oficial (ITC-BT-38, ITC-BT-28, RD 487/2022)
// o calculados por fórmula. Lo pendiente de verificar está marcado con ⚠ en cada ficha.
var HOSP=(()=>{
const N=a=>a.map(x=>({v:x[0],l:x[1]})),F=x=>isFinite(x)?(Math.round(x*100)/100).toLocaleString('es-ES'):'—';
const A=3.9083e-3,B=-5.775e-7,C=-4.183e-12; // IEC 60751
const rt=(t,r0)=>r0*(1+A*t+B*t*t+(t<0?C*(t-100)*t*t*t:0));
const tr=(r,r0)=>{let t=(r/r0-1)/A;for(let i=0;i<30;i++)t-=(rt(t,r0)-r)/(r0*(A+2*B*t));return t};
const TG='Teoría y tablas';
return {
hno:{n:'Qué manda',i:'⚖️',b:[
{t:'norm',g:TG,title:'Qué norma manda en un hospital',sm:'Orden de prioridad',pts:[
'No existe una «ley del hospital»: cada instalación tiene su reglamento (REBT, RITE, RIPCI, equipos a presión, RD 487/2022…).',
'Orden: ley y real decreto › instrucciones de la comunidad autónoma (DOG en Galicia) › normas UNE › guías y recomendaciones › protocolo interno del hospital.',
'Las UNE son voluntarias salvo que un reglamento las cite. Ejemplo: el RITE da por válidos para hospitales los valores de la UNE 100713.',
'Si el protocolo del hospital es más exigente que la norma, se cumple el del hospital. Nunca uno más laxo.',
'Ante la duda: mira la fecha de verificación de la ficha y consulta el texto oficial o a tu responsable.']},
{t:'table',title:'Periodicidades de mantenimiento (verificadas)',h:['Qué','Cada cuánto','Norma'],r:[
['Vigilante de aislamiento y protecciones del quirófano','Semanal','ITC-BT-38, 2.4.2'],
['Continuidad y aislamiento de circuitos del quirófano','Mensual (mínimo)','ITC-BT-38, 2.4.2'],
['Revisión del quirófano por empresa instaladora autorizada','Anual','ITC-BT-38, 2.4.2'],
['Libro de mantenimiento del quirófano (resultado, fecha y firma)','En cada control','ITC-BT-38, 2.4.3'],
['Temperatura de acumuladores ACS y retorno','Diaria','RD 487/2022, anexo IV'],
['Temperatura en grifos y duchas (muestra rotatoria)','Mensual','RD 487/2022, anexo IV'],
['Revisión de puntos terminales (todos, al menos 1 vez al año)','Mensual rotatoria','RD 487/2022, anexo IV'],
['Purga de grifos y duchas poco usados','Semanal','RD 487/2022, anexo IV'],
['Revisión, limpieza y desinfección de la instalación de agua','Al menos anual (máx. 12 meses)','RD 487/2022, anexo IV'],
['Torres y condensadores evaporativos: separador de gotas, condensador','Semestral','RD 487/2022']],
note:'Además, las inspecciones periódicas de la ITC-BT-05. Textos de ITC leídos en copia del Ministerio: ⚠ contrastar con el consolidado del BOE.'},
{t:'norm',g:TG,title:'Estado de esta sección',sm:'Qué falta',pts:[
'✔ Hecho: eléctrica de quirófano y emergencias, Legionella (agua sanitaria), instrumentación.',
'⚠ Pendiente de verificar: climatización y salas limpias (UNE 100713), gases medicinales (UNE-EN ISO 7396-1), esterilización, incendios y autoprotección, normativa gallega.']}]},

hel:{n:'Eléctrica',i:'⚡',b:[
{t:'norm',g:TG,title:'Quirófanos · ITC-BT-38',sm:'Lo que exige',pts:[
'Transformador de aislamiento obligatorio, mínimo uno por quirófano, con vigilante de aislamiento (UNE 20615). Cuadro de mando fuera; alarma del vigilante dentro y visible.',
'Tierra: impedancia ≤ 0,2 Ω hasta masas y tomas. Equipotencial: ≤ 0,1 Ω y ≤ 10 mV; unión EE–PT verde-amarillo de 16 mm² como mínimo.',
'Lo alimentado por el transformador de aislamiento no lleva diferencial. Lo que no, diferencial ≤ 30 mA clase A.',
'MBTS: máximo 24 V CA o 50 V CC.',
'Suministro especial (p. ej. baterías) para lámpara y soporte vital: entra en menos de 0,5 s y dura al menos 2 h. La lámpara va siempre por transformador de aislamiento.',
'Suelo antielectrostático: ≤ 1 MΩ (siempre < 100 MΩ). Con 15 renovaciones/h, la zona bajo la mesa deja de ser zona de riesgo.',
'Salas de anestesia con inflamables: Clase I, Zona 1 (ITC-BT-29).'],
note:'⚠ Copia del texto del Ministerio; comprobar el consolidado del BOE.'},
{t:'norm',g:TG,title:'Emergencia y reserva · ITC-BT-28',sm:'Lo que exige',pts:[
'Hospitales, clínicas, sanatorios, ambulatorios y centros de salud: suministro de reserva obligatorio. Todo local de pública concurrencia: alumbrado de emergencia.',
'Conmutación automática: sin corte; muy breve ≤ 0,15 s; breve ≤ 0,5 s; mediano ≤ 15 s; largo > 15 s. El alumbrado de emergencia es de corte breve.',
'Las fuentes propias arrancan al faltar la tensión o bajar del 70 %, y no pueden dar tensión de retorno a la red pública.',
'Alumbrado de evacuación: mínimo 1 lux a nivel de suelo (5 lux en equipos manuales de incendios y cuadros), al menos 1 h.',
'Hospitalización: 5 lux y al menos 2 h. Quirófanos, UCI, curas, paritorios y urgencias: alumbrado de reemplazamiento igual al normal, al menos 2 h.',
'Circuitos de seguridad no autónomos: cable que mantiene el servicio durante y después del incendio (UNE-EN 50200).']},
{t:'calc',title:'Autonomía de un grupo electrógeno',f:[{id:'d',l:'Depósito (litros)',v:1000},{id:'u',l:'Aprovechable (%)',v:90},{id:'c',l:'Consumo a la carga real (l/h)',v:80},{id:'h',l:'Horas objetivo',v:24}],
run:v=>[['Autonomía',F(v.d*v.u/100/v.c)+' h'],['Gasoil aprovechable',F(v.d*v.u/100)+' l'],['Litros para '+F(v.h)+' h',F(v.c*v.h/(v.u/100))+' l']],
note:'Usa el consumo de la ficha del fabricante a la carga real. El % aprovechable es una hipótesis. La autonomía exigida la fija el proyecto o el protocolo del hospital.'},
{t:'calc',title:'Autonomía de un SAI',f:[{id:'v',l:'Tensión del banco (V)',v:192},{id:'a',l:'Capacidad (Ah)',v:100},{id:'w',l:'Carga (W)',v:8000},{id:'e',l:'Rendimiento inversor (%)',v:92},{id:'u',l:'Descarga útil (%)',v:80}],
run:v=>{const wh=v.v*v.a*v.u/100*v.e/100,m=wh/v.w*60;return [['Energía útil',F(wh)+' Wh'],['Autonomía',F(m)+' min'],['¿2 h (quirófano, ITC-BT-38)?',m>=120?'✔ Sí':'✖ No']]},
note:'Ramas en paralelo: suma los Ah. Con baterías viejas o descargas rápidas la autonomía real baja: comprueba con la curva del fabricante y con una prueba.'}]},

hle:{n:'Legionella',i:'🦠',b:[
{t:'calc',title:'¿Cumple la temperatura medida?',f:[{id:'p',l:'Punto de control',v:60,o:N([[60,'Acumulador final de ACS (≥ 60 °C)'],[50,'Retorno de ACS (≥ 50 °C)'],[50,'Grifo o ducha (≥ 50 °C)'],[70,'Interacumulador de doble tanque (≥ 70 °C)']])},{id:'t',l:'Temperatura medida (°C)',v:58}],
run:v=>[['Mínimo exigido',F(v.p)+' °C'],['Resultado',v.t>=v.p?'✔ Cumple':'✖ Por debajo del mínimo']],note:'Valores del RD 487/2022. Registra siempre la medida y avisa a tu responsable si no cumple.'},
{t:'norm',g:TG,title:'RD 487/2022 · agua sanitaria',sm:'Lo esencial',pts:[
'Revisión, limpieza y desinfección de toda la instalación: al menos una vez al año, sin pasar de 12 meses.',
'Diario: temperatura en acumuladores finales (≥ 60 °C) y retorno (≥ 50 °C). Mensual: grifos y duchas por muestreo rotatorio (≥ 50 °C), incluidos los más cercanos y los más lejanos.',
'Acumuladores: 60 °C homogéneos; doble tanque, mínimo 70 °C. Sin acumulación: 60 °C a la salida.',
'Tramos sin circulación asegurada a más de 50 °C: no más de 5 m ni 3 l de agua almacenada.',
'Grifos y duchas poco usados: abrir semanalmente unos minutos.',
'⚠ Pendiente de confirmar en el BOE: tratamiento de centros sanitarios como instalaciones prioritarias (Plan Sanitario frente a Legionella) y posibles modificaciones posteriores del RD.']}]},

hin:{n:'Instrumentación',i:'🎛️',b:[
{t:'calc',title:'Señal 4–20 mA a valor real',f:[{id:'i',l:'Corriente (mA)',v:12},{id:'lo',l:'Valor a 4 mA',v:0},{id:'hi',l:'Valor a 20 mA',v:10}],
run:v=>[['Valor real',F(v.lo+(v.i-4)/16*(v.hi-v.lo))],['% de escala',F((v.i-4)/16*100)+' %'],['Estado',v.i<3.6||v.i>21?'⚠ Fuera de 3,6–21 mA: posible fallo (cable, sensor)':v.i<4||v.i>20?'Fuera de escala':'Normal']],
note:'Ej.: sensor de 0–10 bar a 12 mA = 5 bar. Criterio habitual de fallo: menos de 3,6 mA o más de 21 mA (NAMUR); confirma con el manual del equipo.'},
{t:'calc',title:'Valor a señal 4–20 mA',f:[{id:'x',l:'Valor',v:5},{id:'lo',l:'Valor a 4 mA',v:0},{id:'hi',l:'Valor a 20 mA',v:10}],run:v=>[['Corriente',F(4+16*(v.x-v.lo)/(v.hi-v.lo))+' mA']]},
{t:'calc',title:'PT100 / PT1000: resistencia a temperatura',f:[{id:'s',l:'Sonda',v:100,o:N([[100,'PT100'],[1000,'PT1000']])},{id:'r',l:'Resistencia (Ω)',v:119.4}],run:v=>[['Temperatura',F(tr(v.r,v.s))+' °C']],note:'Fórmula IEC 60751 (α = 0,00385).'},
{t:'calc',title:'PT100 / PT1000: temperatura a resistencia',f:[{id:'s',l:'Sonda',v:100,o:N([[100,'PT100'],[1000,'PT1000']])},{id:'t',l:'Temperatura (°C)',v:50}],run:v=>[['Resistencia',F(rt(v.t,v.s))+' Ω']]},
{t:'table',title:'Tabla PT100 y PT1000',h:['°C','PT100 (Ω)','PT1000 (Ω)'],r:[-50,-20,0,20,40,60,80,100,150,200].map(t=>[t,rt(t,100).toFixed(2).replace('.',','),rt(t,1000).toFixed(1).replace('.',',')])},
{t:'calc',title:'Variador y motor',f:[{id:'f',l:'Frecuencia (Hz)',v:50},{id:'p',l:'Polos',v:4,o:N([[2,'2'],[4,'4'],[6,'6'],[8,'8']])},{id:'k',l:'Potencia en el eje (kW)',v:7.5},{id:'s',l:'Deslizamiento (%)',v:3}],
run:v=>{const ns=120*v.f/v.p,n=ns*(1-v.s/100);return [['Velocidad síncrona',F(ns)+' rpm'],['Velocidad real aprox.',F(n)+' rpm'],['Par',F(9550*v.k/n)+' N·m']]},note:'Por encima de la frecuencia nominal el par disponible cae.'},
{t:'calc',title:'Conversión de presión',f:[{id:'x',l:'Valor',v:1},{id:'u',l:'Unidad',v:1,o:N([[1,'bar'],[0.01,'kPa'],[0.001,'mbar'],[0.0980665,'m.c.a.'],[0.0689476,'psi'],[0.00133322,'mmHg']])}],
run:v=>{const b=v.x*v.u;return [['bar',F(b)],['kPa',F(b*100)],['mbar',F(b*1000)],['m.c.a.',F(b/0.0980665)],['psi',F(b/0.0689476)],['mmHg',F(b/0.00133322)]]}},
{t:'norm',g:TG,title:'Polímetro: qué medir y cómo',sm:'Chuleta',pts:[
'Tensión: en paralelo, eligiendo CA o CC y empezando por la escala más alta.',
'Continuidad y resistencia: siempre sin tensión y con el circuito aislado; descarga antes los condensadores.',
'Intensidad: en serie y en la entrada correcta (mA o 10 A). Con pinza no abres el circuito. Nunca midas tensión con las puntas en la entrada de corriente.',
'Lazo 4–20 mA: en serie, o la caída de tensión en la resistencia del lazo (250 Ω da 1–5 V).',
'Comprueba que la categoría (CAT) del polímetro y de las puntas vale para el punto de medida.',
'El aislamiento se mide con megóhmetro, no con polímetro, y sin tensión.']}]}
}})();
