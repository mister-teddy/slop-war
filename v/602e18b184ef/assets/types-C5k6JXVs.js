const he={1:{supply:[.5,2],sizes:["small","medium"],premium:0,abilities:1,effects:{summon:!1,control:!1,stun:!1,wall:!1},earliest:120},2:{supply:[1,4],sizes:["small","medium","large"],premium:.15,abilities:2,effects:{summon:!0,control:!1,stun:!0,wall:!0},earliest:300},3:{supply:[2,8],sizes:["medium","large","massive"],premium:.3,abilities:3,effects:{summon:!0,control:!0,stun:!0,wall:!0},earliest:540}},ee={hp:[1,1500],armor:[0,5],shields:[0,1e3],energyMax:[25,250],speed:[0,6],sight:[2,14],weaponRange:[.1,12],weaponCooldown:[.1,30],weaponDamage:[1,300],weaponHits:[1,8],splashRadius:[.25,3],cargo:[1,16],limit:[1,3],abilityRange:[0,14],abilityEnergy:[0,250],abilityCooldown:[0,300],effectRadius:[.25,6],effectDuration:[.1,60]},pe={townhall:{minerals:400,gas:0,time:71,supply:15},supply:{minerals:100,gas:0,time:21,supply:8},gas:{minerals:75,gas:0,time:21},production:{minerals:150,gas:0,time:46},research:{minerals:125,gas:0,time:25},utility:{minerals:100,gas:50,time:30}},be={2:{minerals:150,gas:100,time:57},3:{minerals:200,gas:150,time:71}},ye={1:{minerals:100,gas:100,time:60},2:{minerals:150,gas:150,time:80},3:{minerals:200,gas:200,time:100}},ke={small:[200,800],medium:[500,1500],large:[1e3,2500]},j={parts:64,tracksPerAnim:8,keysPerTrack:12},M={tones:6,duration:2,freq:[20,8e3]};class we{list=[];add(t,r,i,a,d,f){const c={code:t,severity:r,message:d,path:a};i&&(c.owner=i),f&&(c.fix=f),this.list.push(c)}error(t,r,i,a,d){this.add(t,"error",r,i,a,d)}warn(t,r,i,a,d){this.add(t,"warning",r,i,a,d)}info(t,r,i,a){this.add(t,"info",r,i,a)}get errors(){return this.list.filter(t=>t.severity==="error").length}}function ne(n,t){let r,i=1/0;for(const a of t){const d=te(n.toLowerCase(),a.toLowerCase());d<i&&(i=d,r=a)}return r!==void 0&&i<=Math.max(2,Math.floor(n.length/3))?r:void 0}function te(n,t){const r=Array.from({length:n.length+1},(i,a)=>[a,...Array(t.length).fill(0)]);for(let i=1;i<=t.length;i++)r[0][i]=i;for(let i=1;i<=n.length;i++)for(let a=1;a<=t.length;a++)r[i][a]=Math.min(r[i-1][a]+1,r[i][a-1]+1,r[i-1][a-1]+(n[i-1]===t[a-1]?0:1));return r[n.length][t.length]}function L(n,t,r){const i=ne(n,t),a=t.length?`${r}: ${t.join(", ")}.`:`There are no ${r}.`;return i?`Did you mean '${i}'? ${a}`:a}const s=(n,t,r=!1)=>({t:"number",...n!==void 0&&{min:n},...t!==void 0&&{max:t},int:r}),y=n=>s(n[0],n[1]),o={t:"string",nonEmpty:!0},p={t:"boolean"},h=(...n)=>({t:"enum",values:n}),b=(n,t,r)=>({t:"array",of:n,...t!==void 0&&{min:t},...r!==void 0&&{max:r}}),u=n=>({t:"object",fields:Object.fromEntries(Object.entries(n).map(([t,r])=>[t,Array.isArray(r)?{spec:r[0],required:!0}:{spec:r}]))}),e=n=>[n,"required"],w=(n,t)=>({...u(t),name:n}),H=["light","armored","bio","mech","massive","psionic"],Y=["bullet","shell","spit","feather","bubble","spike","orb","beam"],g=ee,X=u(Object.fromEntries([...H,"structure"].map(n=>[n,s(0,200)]))),I=w("Status",{speed:s(-.9,1),attackSpeed:s(-.9,1),damage:s(-.9,1),armor:s(-5,5),root:p,stun:p,blind:p,cloak:p,dot:s(0,100),hot:s(0,100),control:p,taunt:p}),N=w("Weapon",{name:e(o),damage:e(y(g.weaponDamage)),hits:s(g.weaponHits[0],g.weaponHits[1],!0),cooldown:e(y(g.weaponCooldown)),range:e(y(g.weaponRange)),minRange:s(.5,8),suicide:p,targets:e(h("ground","air","both")),bonus:X,splash:u({radius:e(y(g.splashRadius)),falloff:h("none","linear"),friendly:p}),line:u({width:e(s(.2,2.5))}),cone:u({arc:e(s(15,180)),friendly:p}),bounce:u({count:e(s(1,5,!0)),range:e(s(1,6)),decay:s(.2,1)}),slow:u({amount:e(s(.05,.75)),duration:e(s(.1,10))}),onHit:u({status:e(I),duration:e(s(.1,15))}),fireWhileMoving:p,projectile:u({speed:e(s(1,40)),look:e(h(...Y))})}),C=y(g.effectDuration),S={t:"tagged",tag:"kind",name:"Effect",variants:{damage:u({kind:e(o),amount:e(s(1,500)),bonus:X}),heal:u({kind:e(o),amount:e(s(1,500))}),barrier:u({kind:e(o),amount:e(s(1,500)),duration:e(C)}),energy:u({kind:e(o),amount:e(s(1,200))}),status:u({kind:e(o),status:e(I),duration:e(C)}),area:u({kind:e(o),radius:e(y(g.effectRadius)),affects:e(h("enemies","allies","all")),effect:e({t:"lazy",get:()=>S})}),cone:u({kind:e(o),radius:e(s(1,10)),arc:e(s(15,180)),affects:e(h("enemies","allies","all")),effect:e({t:"lazy",get:()=>S})}),line:u({kind:e(o),length:e(s(1,12)),width:e(s(.2,3)),affects:e(h("enemies","allies","all")),effect:e({t:"lazy",get:()=>S})}),zone:u({kind:e(o),radius:e(y(g.effectRadius)),duration:e(s(.5,30)),every:s(.2,5),affects:e(h("enemies","allies","all")),effect:e({t:"lazy",get:()=>S})}),wall:u({kind:e(o),radius:e(s(.5,2.5)),duration:e(s(1,20))}),delay:u({kind:e(o),seconds:e(s(.1,10)),effect:e({t:"lazy",get:()=>S})}),projectile:u({kind:e(o),speed:e(s(1,40)),look:e(h(...Y)),effect:e({t:"lazy",get:()=>S})}),channel:u({kind:e(o),duration:e(C),every:e(s(.1,5)),effect:e({t:"lazy",get:()=>S}),leash:s(1,16)}),sequence:u({kind:e(o),effects:e(b({t:"lazy",get:()=>S},1,6))}),summon:u({kind:e(o),unit:e(o),count:e(s(1,8,!0)),duration:C}),pull:u({kind:e(o),distance:e(s(.5,12))}),push:u({kind:e(o),distance:e(s(.5,12))}),blink:u({kind:e(o),distance:e(s(.5,14))}),reveal:u({kind:e(o),radius:e(s(1,14)),duration:e(C)}),mode:u({kind:e(o),to:e(o)})}},J=u({air:p,ground:p,attributes:b(h(...H),1,4),units:p}),G=w("Aura",{radius:e(s(1,10)),affects:e(h("allies","enemies","all")),status:e(I),only:J}),Q=w("Ability",{name:e(o),desc:e(o),target:e(h("self","point","unit","ally","enemy")),range:y(g.abilityRange),energy:y(g.abilityEnergy),cooldown:y(g.abilityCooldown),hp:s(1,200),only:J,effect:e(S),research:o,autocast:p}),R=s(-16,16),v={t:"tuple",of:[R,R]},U={part:o,fill:{t:"paint"},stroke:{t:"paint"},width:s(.01,5)},re=(n,t)=>Object.fromEntries(Object.entries(t).map(([r,i])=>[r,{...i,name:n}])),ie=w("CurveSegment",{cp1:e(v),cp2:v,to:e(v)}),ae={t:"tagged",tag:"shape",name:"Shape",variants:re("PartBase",{circle:u({shape:e(o),...U,x:e(R),y:e(R),r:e(s(.01,16))}),ellipse:u({shape:e(o),...U,x:e(R),y:e(R),rx:e(s(.01,16)),ry:e(s(.01,16)),rotate:s(-360,360)}),rect:u({shape:e(o),...U,x:e(R),y:e(R),w:e(s(.01,32)),h:e(s(.01,32)),round:s(0,1),rotate:s(-360,360)}),poly:u({shape:e(o),...U,points:e(b(v,3,24))}),line:u({shape:e(o),...U,from:e(v),to:e(v)}),curve:u({shape:e(o),...U,start:e(v),segments:e(b(ie,1,16)),closed:p})})},D=w("Track",{part:e(o),period:e(s(.1,10)),keys:e(b(w("Keyframe",{t:e(s(0,1)),dx:s(-.5,.5),dy:s(-.5,.5),rotate:s(-360,360),scale:s(.05,2.5),alpha:s(0,1)}),2,j.keysPerTrack))}),O=w("Sprite",{parts:e(b(ae,1,j.parts)),scale:s(.1,2),anim:u({idle:b(D,0,j.tracksPerAnim),move:b(D,0,j.tracksPerAnim),attack:b(D,0,j.tracksPerAnim),death:b(D,0,j.tracksPerAnim)})}),Z=w("Mode",{name:e(o),switchTime:e(s(0,10)),speed:y(g.speed),armor:y(g.armor),weapons:b(N,0,3),air:p,hidden:p,art:O}),se=w("Tone",{wave:e(h("sine","square","saw","triangle","noise")),freq:{t:"numOrPair",min:M.freq[0],max:M.freq[1]},duration:e(s(.01,M.duration)),delay:s(0,1.5),attack:s(0,1),gain:s(0,1),filter:u({type:e(h("lowpass","highpass","bandpass")),freq:e(s(20,12e3))})}),W=b(se,1,M.tones),F=w("Sounds",{attack:W,death:W,ready:W,ability:{t:"record",of:W}}),oe=w("UnitDef",{name:e(o),desc:e(o),tier:e(s(1,3,!0)),from:o,morphFrom:o,requires:b(o),supply:e(s(0,8)),hp:e(y(g.hp)),armor:e(y(g.armor)),shields:y(g.shields),energy:u({max:e(y(g.energyMax)),start:e(s(0,250))}),speed:e(y(g.speed)),sight:e(y(g.sight)),size:e(h("small","medium","large","massive")),air:p,attributes:e(b(h(...H),0,4)),weapons:b(N,0,3),abilities:{t:"record",of:Q},modes:{t:"record",of:Z},onDeath:S,aura:G,cargo:s(g.cargo[0],g.cargo[1],!0),detector:p,cloaked:p,worker:p,gas:h("none","low","normal","high","only"),limit:s(g.limit[0],g.limit[1],!0),art:e(O),sound:F}),le=w("BuildingDef",{name:e(o),desc:e(o),role:e(h("townhall","supply","gas","production","tech","research","defense","utility")),footprint:e(h("small","medium","large")),techLevel:s(2,3,!0),upgradeOf:o,requires:b(o),trains:b(o),hp:e(s(1,3e3)),armor:e(y(g.armor)),shields:y(g.shields),weapons:b(N,0,2),aura:G,detector:p,cargo:s(1,8,!0),field:s(2,10),spread:s(2,14),gas:h("none","low","normal","high","only"),art:e(O),sound:F}),ue=w("ResearchDef",{name:e(o),desc:e(o),at:e(o),tier:e(s(1,3,!0)),requires:b(o),unit:e(o),stats:u({hp:s(1,300),armor:s(1,3),shields:s(1,200),speed:s(.1,2),sight:s(1,4),range:s(.5,3)}),unlocks:o}),de=w("RaceDef",{id:e(o),name:e(o),desc:e(o),theme:e(o),emblem:O,mechanics:e(w("RaceMechanics",{build:e(h("construct","summon","morph")),production:e(h("queue","eggs")),placement:e(h("anywhere","field","ground")),sustain:e(h("repair","shields","regenerate"))})),worker:e(o),townhall:e(o),units:e({t:"record",of:{t:"lazy",get:()=>({t:"boolean"})}}),buildings:e({t:"record",of:{t:"lazy",get:()=>({t:"boolean"})}}),research:e({t:"record",of:{t:"lazy",get:()=>({t:"boolean"})}})}),ce={hitpoints:"hp",health:"hp",life:"hp",maxhp:"hp",hit_points:"hp",shield:"shields",mana:"energy",movespeed:"speed",movementspeed:"speed",move_speed:"speed",vision:"sight",sightrange:"sight",los:"sight",defense:"armor",armour:"armor",food:"supply",pop:"supply",population:"supply",weapon:"weapons",attack:"weapons",attacks:"weapons",skills:"abilities",spells:"abilities",ability:"abilities",spell:"abilities",description:"desc",producedby:"from",trainedat:"from",builtfrom:"from",requirements:"requires",prerequisites:"requires",sprite:"art",graphics:"art",sounds:"sound",sfx:"sound",dmg:"damage",attackrange:"range",cd:"cooldown",attackspeed:"cooldown",target:"targets",aoe:"splash",radius:"r",color:"fill",colour:"fill"},K={cost:"costs are computed from the unit's stats, weapons, abilities and tier (that is how balance works).",minerals:"the mineral cost is computed from the unit's strength.",gas:'is the gas share ("none" | "low" | "normal" | "high"), not an amount.',price:"prices are computed from the unit's strength.",buildtime:"build time is computed from the unit's price.",buildTime:"build time is computed from the unit's price.",time:"build time is computed from the unit's price."},$=n=>typeof n=="string"?`'${n}'`:Array.isArray(n)?"an array":n===null?"null":typeof n=="object"?"an object":`${typeof n} ${String(n)}`,P=n=>{switch(n.t){case"number":return"a number";case"string":return"a string";case"boolean":return"true or false";case"enum":return`one of ${n.values.map(t=>`'${t}'`).join(", ")}`;case"array":case"tuple":return"an array";case"numOrPair":return"a number or [start, end]";case"paint":return"a colour like '#a0522d' or 'team' / 'team-dark' / 'team-light'";default:return"an object"}};function A(n,t,r,i,a,d){const f=a.length?a.map(m=>typeof m=="number"?`[${m}]`:m).join(".").replace(/\.\[/g,"["):d,c=`'${f}' in ${d}`;switch(t.t){case"lazy":return A(n,t.get(),r,i,a,d);case"number":{if(typeof n!="number"||!Number.isFinite(n))return r.error("SW1002",i,a,`${c} must be a number, got ${$(n)}.`,typeof n=="string"&&n.trim()!==""&&!Number.isNaN(Number(n))?`Write ${Number(n)} without quotes.`:`Use a number${t.min!==void 0?` between ${t.min} and ${t.max}`:""}.`);if(t.int&&!Number.isInteger(n))return r.error("SW1003",i,a,`${c} must be a whole number, got ${n}.`,`Use ${Math.round(n)}.`);if(t.min!==void 0&&n<t.min||t.max!==void 0&&n>t.max){const m=n<(t.min??-1/0)?t.min:t.max;return r.error("SW1003",i,a,`${c} is ${n}; allowed range is ${t.min} to ${t.max}.`,`Use ${m} (the ${n<m?"minimum":"maximum"}) or a value in range.`)}return}case"string":return typeof n!="string"?r.error("SW1002",i,a,`${c} must be a string, got ${$(n)}.`,"Write it in quotes."):t.nonEmpty&&!n.trim()?r.error("SW1006",i,a,`${c} must not be empty.`,`Write a short ${a.at(-1)==="desc"?"description":"value"}.`):void 0;case"boolean":return typeof n!="boolean"?r.error("SW1002",i,a,`${c} must be true or false, got ${$(n)}.`):void 0;case"enum":return typeof n!="string"||!t.values.includes(n)?r.error("SW1005",i,a,`${c} is ${$(n)}, which isn't allowed.`,typeof n=="string"?L(n,[...t.values],"Allowed values"):`Use ${P(t)}.`):void 0;case"paint":{const m=l=>typeof l=="string"&&(/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(l)||["team","team-dark","team-light"].includes(l));if(m(n))return;if(n&&typeof n=="object"&&!Array.isArray(n)){const l=n,k=()=>{if(!Array.isArray(l.stops)||l.stops.length!==2){r.error("SW1002",i,[...a,"stops"],`'stops' in ${d} must be [startColour, endColour].`);return}l.stops.forEach((x,B)=>{m(x)||r.error("SW4003",i,[...a,"stops",B],`Gradient stop ${B} in ${d} is ${$(x)}, not a colour.`,`Use ${P(t)}.`)})};if(l.kind==="linear"){A(n,u({kind:e(o),from:e(v),to:e(v),stops:e(b(o,2,2))}),r,i,a,d),k();return}if(l.kind==="radial"){A(n,u({kind:e(o),x:e(R),y:e(R),r:e(s(.01,16)),stops:e(b(o,2,2))}),r,i,a,d),k();return}}return r.error("SW4003",i,a,`${c} is ${$(n)}, not a colour or gradient.`,`Use ${P(t)}, or linearGradient / radialGradient.`)}case"numOrPair":if(typeof n=="number")return A(n,s(t.min,t.max),r,i,a,d);if(Array.isArray(n)&&n.length===2){n.forEach((m,l)=>A(m,s(t.min,t.max),r,i,[...a,l],d));return}return r.error("SW1002",i,a,`${c} must be ${P(t)}, got ${$(n)}.`);case"tuple":if(!Array.isArray(n)||n.length!==t.of.length)return r.error("SW1002",i,a,`${c} must be an array of ${t.of.length} values, got ${$(n)}.`,"Write it as [x, y].");t.of.forEach((m,l)=>A(n[l],m,r,i,[...a,l],d));return;case"array":if(!Array.isArray(n))return r.error("SW1002",i,a,`${c} must be an array, got ${$(n)}.`,"Wrap it in [ ].");if(t.min!==void 0&&n.length<t.min)return r.error("SW1007",i,a,`${c} needs at least ${t.min} item${t.min===1?"":"s"}, has ${n.length}.`);if(t.max!==void 0&&n.length>t.max)return r.error("SW1007",i,a,`${c} has ${n.length} items; the maximum is ${t.max}.`,`Remove ${n.length-t.max}.`);n.forEach((m,l)=>A(m,t.of,r,i,[...a,l],d));return;case"record":if(!n||typeof n!="object"||Array.isArray(n))return r.error("SW1002",i,a,`${c} must be an object, got ${$(n)}.`);for(const[m,l]of Object.entries(n))t.of.t==="lazy"&&t.of.get().t==="boolean"||A(l,t.of,r,i,[...a,m],d);return;case"tagged":{if(!n||typeof n!="object")return r.error("SW1002",i,a,`${c} must be an object with '${t.tag}', got ${$(n)}.`);const m=n[t.tag],l=typeof m=="string"?t.variants[m]:void 0;return l?A(n,l,r,i,a,d):r.error("SW1005",i,[...a,t.tag],`${c} has ${t.tag} ${$(m)}, which isn't allowed.`,L(String(m),Object.keys(t.variants),`Allowed ${t.tag} values`))}case"object":{if(!n||typeof n!="object"||Array.isArray(n))return r.error("SW1002",i,a,`${c} must be an object, got ${$(n)}.`,"Write it as { ... }.");const m=n;for(const[l,k]of Object.entries(t.fields)){if(m[l]===void 0){k.required&&r.error("SW1001",i,a,`${a.length?c:d} is missing required field '${l}'.`,`Add ${l}: <${P(k.spec)}>.`);continue}A(m[l],k.spec,r,i,[...a,l],d)}for(const l of Object.keys(m)){if(l in t.fields)continue;const k=`${a.length?`'${f}' of `:""}${d}`;if(K[l]&&"tier"in t.fields){r.error("SW1008",i,[...a,l],`'${l}' can't be set on ${k}: ${K[l]}`,`Remove '${l}'. Run 'slop check --prices' to see the computed value.`);continue}const x=ce[l.toLowerCase()],B=x&&x in t.fields?`Did you mean '${x}'?`:L(l,Object.keys(t.fields),"Known fields");r.error("SW1004",i,[...a,l],`Unknown field '${l}' in ${k}.`,B)}return}}}function $e(n){const t={};let r=null,i=null,a=null;const d=f=>{r&&a&&((t[r]??={})[f]=a),a=null};for(const f of n.split(`
`)){const c=f.trim(),m=/^(?:export )?(?:interface|type) (\w+)/.exec(f);if(m){r=m[1],a=null;continue}if(i){const x=c.includes("*/");i.push(c.replace(/\*\/.*$/,"").replace(/^\*\s?/,"")),x&&(a=i.join(" ").replace(/\s+/g," ").trim(),i=null);continue}if(c.startsWith("/**")){const x=c.slice(3);x.includes("*/")?a=x.replace(/\*\/.*$/,"").trim():i=[x.trim()];continue}const l=/^ {2}(\w+)\??:/.exec(f);l&&d(l[1]);const k=/^ {2}\| \(?(?:\w+ & )?\{ (?:kind|shape): '(\w+)'/.exec(f);k&&d(k[1]),f.startsWith("}")&&(r=null)}return t}const T=n=>n.t==="lazy"?T(n.get()):n;function _(n,t){const r=T(n);return r.t==="object"?r:r.t==="tagged"&&typeof t=="string"&&r.variants[t]||null}function me(n,t,r){const i=T(n);switch(i.t){case"array":return i.of;case"tuple":return i.of[Number(t)];case"record":return i.of;case"numOrPair":return{t:"number",min:i.min,max:i.max};default:return i.t==="tagged"&&t===i.tag?{t:"enum",values:Object.keys(i.variants)}:_(i,r)?.fields[String(t)]?.spec}}const q=n=>String(+n.toFixed(3));function E(n,t=0){const r=T(n);switch(r.t){case"number":return`${r.int?"whole number":"number"}${r.min!==void 0&&r.max!==void 0?` ${q(r.min)}..${q(r.max)}`:""}`;case"string":return"string";case"boolean":return"boolean";case"enum":return r.values.map(i=>`'${i}'`).join(" | ");case"array":{const i=r.max!==void 0?` (${r.min?`${r.min}..`:"max "}${r.max})`:"",a=E(r.of,t+1);return`${a.includes(" | ")?`(${a})`:a}[]${i}`}case"tuple":return`[${r.of.map(i=>E(i,t+1)).join(", ")}]`;case"record":return`{ [id]: ${E(r.of,t+1)} }`;case"numOrPair":return`number ${q(r.min)}..${q(r.max)} or [start, end]`;case"paint":return"'#rrggbb' | 'team' | 'team-dark' | 'team-light' | gradient";case"tagged":return r.name??`{ ${r.tag}: ... }`;case"object":return r.name?r.name:t>1?"{ ... }":`{ ${Object.entries(r.fields).map(([i,a])=>`${i}${a.required?"":"?"}: ${E(a.spec,t+1)}`).join("; ")} }`;default:return"unknown"}}function V(n,t,r){const i=_(n,r);return i?Object.entries(i.fields).map(([a,d])=>({key:a,spec:d.spec,required:!!d.required,type:E(d.spec),doc:i.name&&t[i.name]?.[a]||void 0})):[]}function xe(n,t,r,i){let a=n,d,f=r;for(const c of t){if(!a)return;const m=T(a),l=m.t==="tagged"?f?.[m.tag]:void 0,k=_(m,l);d=k?.name&&i[k.name]?.[c]||void 0,a=me(m,c,l),f=f&&typeof f=="object"?f[c]:void 0}return a&&{spec:a,type:E(a),doc:d}}function fe(n,t,r){const i=T(n);return i.t==="tagged"&&i.name?r[i.name]?.[t]:void 0}function z(n){const t=T(n);switch(t.t){case"number":return t.min!==void 0&&t.max!==void 0?t.min>0?t.min:Math.min(1,t.max):0;case"string":return"new";case"boolean":return!0;case"enum":return t.values[0];case"array":return Array.from({length:t.min??0},()=>z(t.of));case"tuple":return t.of.map(z);case"record":return{};case"numOrPair":return t.min;case"paint":return"team";case"tagged":{const[r,i]=Object.entries(t.variants)[0];return{...z(i),[t.tag]:r}}case"object":return Object.fromEntries(Object.entries(t.fields).filter(([,r])=>r.required).map(([r,i])=>[r,z(i.spec)]));default:return null}}const ge=[{title:"Unit",spec:oe},{title:"Weapon",spec:N},{title:"Ability",spec:Q},{title:"Effect",spec:S},{title:"Status",spec:I},{title:"Aura",spec:G},{title:"Mode",spec:Z},{title:"Sprite",spec:O},{title:"Sounds",spec:F},{title:"Building",spec:le},{title:"Research",spec:ue},{title:"Race",spec:de}];function Se(n,t){const r=["Units of measure: distances in tiles, speeds in tiles/s, times in seconds, percentages 0..1. Costs are computed, never written.",""],i=a=>`  ${a.key}${a.required?"*":""}: ${a.type}${a.doc?`. ${a.doc}`:""}`;for(const{title:a,spec:d}of ge){if(t&&t.toLowerCase()!==a.toLowerCase())continue;const f=T(d);if(f.t==="tagged"){r.push(`${a}: pick one by '${f.tag}'`);for(const[c,m]of Object.entries(f.variants)){const l=fe(f,c,n);r.push(`  ${f.tag}: '${c}'${l?`. ${l}`:""}`);for(const k of V(m,n))k.key!==f.tag&&r.push(`  ${i(k)}`)}}else{r.push(`${a}`);for(const c of V(f,n))r.push(i(c))}r.push("")}return r.join(`
`).trim()}const Ae=`// The Slop War content contract. Everything a race, unit or building can be is described
// here. Costs are never written by content authors: the checker prices every unit from
// its stats, abilities and tier (see @slopwar/check), so a "god unit" is legal but expensive.
//
// Units of measure (same everywhere):
//   distances / ranges / radii: tiles        speeds: tiles per second
//   times / cooldowns / durations: seconds   percentages: 0..1 (0.3 = 30 %)

/** Tech tier. Tier 1 is available from the start; tiers 2 and 3 are unlocked by the
 * race's tech-level buildings, whose cost and build time are fixed by the engine. */
export type Tier = 1 | 2 | 3;

export type Attribute = 'light' | 'armored' | 'bio' | 'mech' | 'massive' | 'psionic';
export type TargetFilter = 'ground' | 'air' | 'both';
/** Collision size. 'massive' is tier 3 only. */
export type Size = 'small' | 'medium' | 'large' | 'massive';
/** Footprint of a building, in tiles: small 2x2, medium 3x3, large 5x5. */
export type Footprint = 'small' | 'medium' | 'large';

// ---------------------------------------------------------------------------
// Race mechanics: engine-provided rules a race picks from (each pick changes how the
// engine runs that race). New options are added by the engine, never by content.
// ---------------------------------------------------------------------------

export interface RaceMechanics {
  /** How workers make buildings.
   *  'construct': the worker stays until the building is finished (can repair).
   *  'summon': the worker starts it and is free immediately; it builds itself.
   *  'morph': the worker is consumed and becomes the building. */
  build: 'construct' | 'summon' | 'morph';
  /** How units are produced.
   *  'queue': buildings train units one after another from a queue.
   *  'eggs': the townhall lays eggs over time; any egg can hatch into any unlocked unit. */
  production: 'queue' | 'eggs';
  /** Where buildings may be placed.
   *  'anywhere': any buildable ground.
   *  'field': inside the field of a building with \`field\` set (power-pylon style).
   *  'ground': on the race's own spreading ground (created by buildings with \`spread\`). */
  placement: 'anywhere' | 'field' | 'ground';
  /** How the race recovers health.
   *  'repair': workers repair mechanical units and buildings.
   *  'shields': units and buildings may have regenerating shields.
   *  'regenerate': everything slowly heals over time. */
  sustain: 'repair' | 'shields' | 'regenerate';
}

// ---------------------------------------------------------------------------
// Combat
// ---------------------------------------------------------------------------

export interface Weapon {
  name: string;
  /** Damage per hit, before armor. */
  damage: number;
  /** Hits per attack; armor applies to each hit. Default 1. */
  hits?: number;
  /** Seconds between attacks. */
  cooldown: number;
  /** Attack range in tiles. 1 or less is melee. */
  range: number;
  /** Can't hit targets closer than this (artillery). */
  minRange?: number;
  /** The attacker dies when it hits (suicide bomber). Priced as one burst, not damage over time. */
  suicide?: boolean;
  targets: TargetFilter;
  /** Extra damage per hit against an attribute (or against buildings). */
  bonus?: Partial<Record<Attribute | 'structure', number>>;
  /** Damage also hits everything within \`radius\` of the target. */
  splash?: { radius: number; falloff?: 'none' | 'linear'; /** Also hurts own units. */ friendly?: boolean };
  /** Penetrates along a line from attacker to max \`range\`, hitting enemies within \`width\` tiles. */
  line?: { width: number };
  /** Cleaves or sprays a forward cone of \`arc\` degrees out to \`range\`. */
  cone?: { arc: number; /** Also hurts own units. */ friendly?: boolean };
  /** Chains to up to \`count\` additional enemies within \`range\` tiles; each jump multiplies damage by \`decay\` (default 0.7). */
  bounce?: { count: number; range: number; decay?: number };
  /** Each hit slows the target. */
  slow?: { amount: number; duration: number };
  /** Each hit applies a status effect to the primary target. */
  onHit?: { status: Status; duration: number };
  /** Fires while moving without stopping to turn and plant. */
  fireWhileMoving?: boolean;
  /** Drawn projectile; omitted = instant hit (beam, bite, bullet). */
  projectile?: { speed: number; look: ProjectileLook };
}

export type ProjectileLook = 'bullet' | 'shell' | 'spit' | 'feather' | 'bubble' | 'spike' | 'orb' | 'beam';

// ---------------------------------------------------------------------------
// Abilities: built from typed effect blocks. The checker prices each block, so
// abilities are part of the unit's cost. \`U\` = this race's unit ids (for summon).
// ---------------------------------------------------------------------------

export interface Status {
  /** Movement speed change, e.g. -0.5 = 50 % slower, 0.3 = 30 % faster. */
  speed?: number;
  /** Attack speed change, same convention. */
  attackSpeed?: number;
  /** Damage dealt change, same convention. */
  damage?: number;
  /** Flat armor change. */
  armor?: number;
  /** Cannot move. */
  root?: boolean;
  /** Cannot move, attack or cast. */
  stun?: boolean;
  /** Attack range becomes melee. */
  blind?: boolean;
  /** Hidden unless detected. */
  cloak?: boolean;
  /** Damage per second. */
  dot?: number;
  /** Healing per second. */
  hot?: number;
  /** The caster controls the target (channeled). Tier 3 only. */
  control?: boolean;
  /** Must attack the caster, ignoring orders. */
  taunt?: boolean;
}

export type Effect<U extends string = never> =
  | { kind: 'damage'; amount: number; bonus?: Partial<Record<Attribute | 'structure', number>> }
  | { kind: 'heal'; amount: number }
  | { kind: 'barrier'; amount: number; duration: number }
  | { kind: 'energy'; amount: number }
  | { kind: 'status'; status: Status; duration: number }
  | { kind: 'area'; radius: number; affects: 'enemies' | 'allies' | 'all'; effect: Effect<U> }
  | { kind: 'cone'; radius: number; arc: number; affects: 'enemies' | 'allies' | 'all'; effect: Effect<U> }
  | { kind: 'line'; length: number; width: number; affects: 'enemies' | 'allies' | 'all'; effect: Effect<U> }
  /** Persistent ground zone that pulses \`effect\` every \`every\` seconds (default 0.5) for \`duration\` seconds. */
  | { kind: 'zone'; radius: number; duration: number; every?: number; affects: 'enemies' | 'allies' | 'all'; effect: Effect<U> }
  /** Temporary impassable ground barrier (Force Field) of \`radius\` tiles for \`duration\` seconds. Tier 2+. */
  | { kind: 'wall'; radius: number; duration: number }
  | { kind: 'delay'; seconds: number; effect: Effect<U> }
  | { kind: 'projectile'; speed: number; look: ProjectileLook; effect: Effect<U> }
  | { kind: 'channel'; duration: number; every: number; effect: Effect<U>; /** Breaks if the target gets farther than this. */ leash?: number }
  | { kind: 'sequence'; effects: readonly Effect<U>[] }
  | { kind: 'summon'; unit: U; count: number; duration?: number }
  | { kind: 'pull'; distance: number }
  | { kind: 'push'; distance: number }
  | { kind: 'blink'; distance: number }
  | { kind: 'reveal'; radius: number; duration: number }
  /** Switch to one of the unit's \`modes\`, or back to its normal stats with 'base'. */
  | { kind: 'mode'; to: string };

export type AbilityTarget = 'self' | 'point' | 'unit' | 'ally' | 'enemy';

export interface Ability<U extends string = never, R extends string = never> {
  name: string;
  desc: string;
  target: AbilityTarget;
  /** Cast range in tiles (not needed for 'self'). */
  range?: number;
  energy?: number;
  cooldown?: number;
  /** Health the caster pays per cast (e.g. a stim). */
  hp?: number;
  /** Restrict what it may target or affect (e.g. heal 'bio' only, a stun that only hits air). */
  only?: { air?: boolean; ground?: boolean; attributes?: readonly Attribute[]; units?: boolean };
  effect: Effect<U>;
  /** Research that unlocks this ability. */
  research?: R;
  /** Cast automatically when useful (heals, auras). */
  autocast?: boolean;
}

/** Continuous status aura emitted around a unit or defense/utility building. */
export interface Aura {
  /** Radius in tiles. */
  radius: number;
  affects: 'allies' | 'enemies' | 'all';
  status: Status;
  only?: Ability['only'];
}

/** An alternate stat block the unit switches to with a \`mode\` effect (siege, burrow, land...).
 * Only the fields given change; everything else stays. */
export interface Mode {
  name: string;
  /** Seconds to switch. */
  switchTime: number;
  speed?: number;
  armor?: number;
  weapons?: readonly Weapon[];
  air?: boolean;
  /** Hidden (burrowed / submerged). */
  hidden?: boolean;
  /** Optional sprite override while in this mode (e.g. deployed siege artillery or folded wings). */
  art?: Sprite;
}

// ---------------------------------------------------------------------------
// Art & sound: data, drawn and synthesized by the engine (SVG-like conventions).
// Coordinates are normalized: for a unit, its collision circle is radius 1 and it faces +x;
// for a building, its footprint spans -1..1 in x and y. Everything must stay within 1.6
// (after \`scale\`). y points down, like SVG/canvas.
// ---------------------------------------------------------------------------

export type Color = \`#\${string}\`;
/** A literal colour, or one derived from the owning player's team colour. */
export type PaintColor = Color | 'team' | 'team-dark' | 'team-light';
/** Linear or radial two-stop gradient in sprite space. */
export type GradientPaint =
  | { kind: 'linear'; from: readonly [number, number]; to: readonly [number, number]; stops: readonly [PaintColor, PaintColor] }
  | { kind: 'radial'; x: number; y: number; r: number; stops: readonly [PaintColor, PaintColor] };
export type Paint = PaintColor | GradientPaint;

interface PartBase {
  /** Name, so animations can move it. */
  part?: string;
  fill?: Paint;
  stroke?: Paint;
  /** Stroke width in unit space. */
  width?: number;
}
/** A quadratic (\`cp1\`, \`to\`) or cubic (\`cp1\`, \`cp2\`, \`to\`) Bezier curve segment. */
export interface CurveSegment {
  cp1: readonly [number, number];
  cp2?: readonly [number, number];
  to: readonly [number, number];
}
export type Shape =
  | (PartBase & { shape: 'circle'; x: number; y: number; r: number })
  | (PartBase & { shape: 'ellipse'; x: number; y: number; rx: number; ry: number; rotate?: number })
  /** x, y = top-left corner (like SVG); \`rotate\` turns it around its centre. */
  | (PartBase & { shape: 'rect'; x: number; y: number; w: number; h: number; round?: number; rotate?: number })
  | (PartBase & { shape: 'poly'; points: readonly (readonly [number, number])[] })
  | (PartBase & { shape: 'line'; from: readonly [number, number]; to: readonly [number, number] })
  | (PartBase & { shape: 'curve'; start: readonly [number, number]; segments: readonly CurveSegment[]; closed?: boolean });

export interface Keyframe {
  /** 0..1 position within the loop (or over the one-shot 'death' clip). */
  t: number;
  dx?: number;
  dy?: number;
  /** Degrees. */
  rotate?: number;
  scale?: number;
  /** Opacity multiplier 0..1. */
  alpha?: number;
}
export interface Track {
  part: string;
  /** Seconds per loop (for 'death', total duration of this track). */
  period: number;
  keys: readonly Keyframe[];
}
export interface Sprite {
  parts: readonly Shape[];
  /** Multiplies every coordinate and size (default 1): draw at any size, then fit it. */
  scale?: number;
  anim?: { idle?: readonly Track[]; move?: readonly Track[]; attack?: readonly Track[]; death?: readonly Track[] };
}

export interface Tone {
  wave: 'sine' | 'square' | 'saw' | 'triangle' | 'noise';
  /** Hz, or [start, end] for a sweep. Ignored for noise. */
  freq?: number | readonly [number, number];
  /** Seconds. */
  duration: number;
  delay?: number;
  attack?: number;
  /** 0..1 */
  gain?: number;
  filter?: { type: 'lowpass' | 'highpass' | 'bandpass'; freq: number };
}
/** One sound = up to 6 tones played together. */
export type Sound = readonly Tone[];

export interface Sounds {
  attack?: Sound;
  death?: Sound;
  /** Played when the unit is created or selected. */
  ready?: Sound;
  /** Per ability id. */
  ability?: Readonly<Record<string, Sound>>;
}

// ---------------------------------------------------------------------------
// Units, buildings, research, race. Type parameters tie references together:
//   U = unit ids, B = building ids, R = research ids of the same race.
// ---------------------------------------------------------------------------

export type GasShare = 'none' | 'low' | 'normal' | 'high' | 'only';

export interface UnitDef<U extends string = string, B extends string = string, R extends string = string> {
  name: string;
  desc: string;
  tier: Tier;
  /** Building that trains it. Eggs races omit it (every unit hatches at the townhall and is
   * unlocked by \`requires\`). Summon-only units omit it too: they cost no supply and are paid
   * for by the ability that summons them. */
  from?: B;
  /** Grows from another unit of the race instead of being trained (costs the difference). */
  morphFrom?: U;
  /** Buildings that must exist first. */
  requires?: readonly B[];
  supply: number;
  hp: number;
  armor: number;
  /** Only for races with \`sustain: 'shields'\`. */
  shields?: number;
  energy?: { max: number; start: number };
  speed: number;
  /** Vision radius in tiles. */
  sight: number;
  size: Size;
  air?: boolean;
  attributes: readonly Attribute[];
  weapons?: readonly Weapon[];
  abilities?: Readonly<Record<string, Ability<U, R>>>;
  modes?: Readonly<Record<string, Mode>>;
  /** Effect triggered at the unit's position when it dies. */
  onDeath?: Effect<U>;
  /** Continuous status aura around this unit. */
  aura?: Aura;
  /** Transport capacity in slots (small 1, medium 2, large 4). */
  cargo?: number;
  detector?: boolean;
  /** Permanently cloaked. */
  cloaked?: boolean;
  /** Gathers resources and builds. Exactly one worker per race. */
  worker?: boolean;
  /** Share of the price paid in gas. Default 'normal'. */
  gas?: GasShare;
  /** Maximum number alive at once (flagships). */
  limit?: number;
  art: Sprite;
  sound?: Sounds;
}

/** Building roles. Costs and build times of every role except 'defense' are fixed by the
 * engine so every race has the same economy; defenses are priced like units. */
export type BuildingRole = 'townhall' | 'supply' | 'gas' | 'production' | 'tech' | 'research' | 'defense' | 'utility';

export interface BuildingDef<U extends string = string, B extends string = string, R extends string = string> {
  name: string;
  desc: string;
  role: BuildingRole;
  footprint: Footprint;
  /** Tech level this building unlocks (role 'tech' only). Every race has exactly one
   * level-2 and one level-3 tech building; their cost and build time are fixed. */
  techLevel?: 2 | 3;
  /** Built by upgrading another building in place (e.g. townhall -> tech townhall). The upgraded
   * building keeps everything the old one did (a townhall upgrade still trains workers, lays
   * eggs and spreads ground), plus its own role. */
  upgradeOf?: B;
  requires?: readonly B[];
  /** For production: 'queue' races train units here; listed for documentation and checks. */
  trains?: readonly U[];
  hp: number;
  armor: number;
  shields?: number;
  weapons?: readonly Weapon[];
  /** Continuous status aura around this building ('defense' or 'utility' roles only). */
  aura?: Aura;
  detector?: boolean;
  /** Garrison slots (bunker): ground units inside shoot out with +1 range and can't be hit. */
  cargo?: number;
  /** Radius of the power field (placement: 'field'). */
  field?: number;
  /** Radius of the race's ground this building spreads (placement: 'ground'). */
  spread?: number;
  /** Share of a defense building's price paid in gas (role 'defense' only). Default 'none'. */
  gas?: GasShare;
  art: Sprite;
  sound?: Sounds;
}

export interface ResearchDef<U extends string = string, B extends string = string> {
  name: string;
  desc: string;
  /** Building that researches it. */
  at: B;
  /** Must match its tech gate: the highest tech level needed by \`at\`, \`requires\` and the unit.
   * Cost and time are fixed per tier (see RESEARCH_COST). */
  tier: Tier;
  requires?: readonly B[];
  /** What it improves. Stat gains are limited to 20 % of the unit's price. */
  unit: U;
  stats?: Partial<Pick<UnitDef, 'hp' | 'armor' | 'shields' | 'speed' | 'sight'>> & { range?: number };
  /** Makes an ability available (the ability must name this research in \`research\`). */
  unlocks?: string;
}

export interface RaceDef<U extends string = string, B extends string = string, R extends string = string> {
  id: string;
  name: string;
  desc: string;
  /** Inspiration, for docs (e.g. "industrious, mechanical, defensive"). */
  theme: string;
  /** The race's flag, drawn wherever the race is named (radius-1 space, centred). */
  emblem?: Sprite;
  mechanics: RaceMechanics;
  worker: U;
  townhall: B;
  units: Readonly<Record<U, UnitDef<U, B, R>>>;
  buildings: Readonly<Record<B, BuildingDef<U, B, R>>>;
  research: Readonly<Record<R, ResearchDef<U, B>>>;
}
`;export{Q as A,pe as B,we as I,ye as R,he as T,oe as U,N as W,be as a,ke as b,de as c,le as d,ue as e,Se as f,ee as g,V as h,xe as i,z as j,E as k,me as l,fe as m,$e as p,T as r,L as s,Ae as t,A as v};
