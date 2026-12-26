const me={1:{supply:[.5,2],sizes:["small","medium"],premium:0,abilities:1,effects:{summon:!1,control:!1,stun:!1,wall:!1},earliest:120},2:{supply:[1,4],sizes:["small","medium","large"],premium:.15,abilities:2,effects:{summon:!0,control:!1,stun:!0,wall:!0},earliest:300},3:{supply:[2,8],sizes:["medium","large","massive"],premium:.3,abilities:3,effects:{summon:!0,control:!0,stun:!0,wall:!0},earliest:540}},Z={hp:[1,1500],armor:[0,5],shields:[0,1e3],energyMax:[25,250],speed:[0,6],sight:[2,14],weaponRange:[.1,14],weaponCooldown:[.1,30],weaponDamage:[1,300],weaponHits:[1,8],splashRadius:[.25,3],cargo:[1,16],limit:[1,3],abilityRange:[0,14],abilityEnergy:[0,250],abilityCooldown:[0,300],effectRadius:[.25,6],effectDuration:[.1,60]},fe={townhall:{minerals:400,gas:0,time:71,supply:15},supply:{minerals:100,gas:0,time:21,supply:8},gas:{minerals:75,gas:0,time:21},production:{minerals:150,gas:0,time:46},research:{minerals:125,gas:0,time:25},utility:{minerals:100,gas:50,time:30}},ge={2:{minerals:150,gas:100,time:57},3:{minerals:200,gas:150,time:71}},he={1:{minerals:100,gas:100,time:60},2:{minerals:150,gas:150,time:80},3:{minerals:200,gas:200,time:100}},be={small:[200,800],medium:[500,1500],large:[1e3,2500]},E={parts:64,tracksPerAnim:8,keysPerTrack:12},M={tones:6,duration:2,freq:[20,8e3]};class pe{list=[];add(t,r,a,o,u,y){const m={code:t,severity:r,message:u,path:o};a&&(m.owner=a),y&&(m.fix=y),this.list.push(m)}error(t,r,a,o,u){this.add(t,"error",r,a,o,u)}warn(t,r,a,o,u){this.add(t,"warning",r,a,o,u)}info(t,r,a,o){this.add(t,"info",r,a,o)}get errors(){return this.list.filter(t=>t.severity==="error").length}}function ee(n,t){let r,a=1/0;for(const o of t){const u=ne(n.toLowerCase(),o.toLowerCase());u<a&&(a=u,r=o)}return r!==void 0&&a<=Math.max(2,Math.floor(n.length/3))?r:void 0}function ne(n,t){const r=Array.from({length:n.length+1},(a,o)=>[o,...Array(t.length).fill(0)]);for(let a=1;a<=t.length;a++)r[0][a]=a;for(let a=1;a<=n.length;a++)for(let o=1;o<=t.length;o++)r[a][o]=Math.min(r[a-1][o]+1,r[a][o-1]+1,r[a-1][o-1]+(n[a-1]===t[o-1]?0:1));return r[n.length][t.length]}function L(n,t,r){const a=ee(n,t),o=t.length?`${r}: ${t.join(", ")}.`:`There are no ${r}.`;return a?`Did you mean '${a}'? ${o}`:o}const i=(n,t,r=!1)=>({t:"number",...n!==void 0&&{min:n},...t!==void 0&&{max:t},int:r}),p=n=>i(n[0],n[1]),s={t:"string",nonEmpty:!0},g={t:"boolean"},h=(...n)=>({t:"enum",values:n}),b=(n,t,r)=>({t:"array",of:n,...t!==void 0&&{min:t},...r!==void 0&&{max:r}}),d=n=>({t:"object",fields:Object.fromEntries(Object.entries(n).map(([t,r])=>[t,Array.isArray(r)?{spec:r[0],required:!0}:{spec:r}]))}),e=n=>[n,"required"],k=(n,t)=>({...d(t),name:n}),F=["light","armored","bio","mech","massive","psionic"],V=Object.keys({bullet:1,shell:1,spit:1,feather:1,bubble:1,spike:1,orb:1,beam:1,pea:1,firepea:1}),f=Z,Y=d(Object.fromEntries([...F,"structure"].map(n=>[n,i(0,200)]))),I=k("Status",{speed:i(-.9,1),attackSpeed:i(-.9,1),damage:i(-.9,1),armor:i(-5,5),root:g,stun:g,blind:g,cloak:g,dot:i(0,100),hot:i(0,100),control:g,taunt:g}),N=k("Weapon",{name:e(s),damage:e(p(f.weaponDamage)),hits:i(f.weaponHits[0],f.weaponHits[1],!0),cooldown:e(p(f.weaponCooldown)),range:e(p(f.weaponRange)),minRange:i(.5,8),suicide:g,targets:e(h("ground","air","both")),bonus:Y,splash:d({radius:e(p(f.splashRadius)),falloff:h("none","linear"),friendly:g}),line:d({width:e(i(.2,2.5))}),cone:d({arc:e(i(15,180)),friendly:g}),bounce:d({count:e(i(1,5,!0)),range:e(i(1,6)),decay:i(.2,1)}),slow:d({amount:e(i(.05,.75)),duration:e(i(.1,10))}),onHit:d({status:e(I),duration:e(i(.1,15))}),fireWhileMoving:g,projectile:d({speed:e(i(1,40)),look:e(h(...V))})}),C=p(f.effectDuration),S={t:"tagged",tag:"kind",name:"Effect",variants:{damage:d({kind:e(s),amount:e(i(1,500)),bonus:Y}),heal:d({kind:e(s),amount:e(i(1,500))}),barrier:d({kind:e(s),amount:e(i(1,500)),duration:e(C)}),energy:d({kind:e(s),amount:e(i(-200,200)),damage:i(.1,3)}),shields:d({kind:e(s),amount:e(i(-500,500))}),status:d({kind:e(s),status:e(I),duration:e(C)}),area:d({kind:e(s),radius:e(p(f.effectRadius)),affects:e(h("enemies","allies","all")),effect:e({t:"lazy",get:()=>S})}),cone:d({kind:e(s),radius:e(i(1,10)),arc:e(i(15,180)),affects:e(h("enemies","allies","all")),effect:e({t:"lazy",get:()=>S})}),line:d({kind:e(s),length:e(i(1,12)),width:e(i(.2,3)),affects:e(h("enemies","allies","all")),effect:e({t:"lazy",get:()=>S})}),zone:d({kind:e(s),radius:e(p(f.effectRadius)),duration:e(i(.5,30)),every:i(.2,5),affects:e(h("enemies","allies","all")),effect:e({t:"lazy",get:()=>S})}),wall:d({kind:e(s),radius:e(i(.5,2.5)),duration:e(i(1,20))}),delay:d({kind:e(s),seconds:e(i(.1,10)),effect:e({t:"lazy",get:()=>S})}),projectile:d({kind:e(s),speed:e(i(1,40)),look:e(h(...V)),effect:e({t:"lazy",get:()=>S})}),channel:d({kind:e(s),duration:e(C),every:e(i(.1,5)),effect:e({t:"lazy",get:()=>S}),leash:i(1,16)}),sequence:d({kind:e(s),effects:e(b({t:"lazy",get:()=>S},1,6))}),summon:d({kind:e(s),unit:e(s),count:e(i(1,8,!0)),duration:C}),pull:d({kind:e(s),distance:e(i(.5,12))}),push:d({kind:e(s),distance:e(i(.5,12))}),blink:d({kind:e(s),distance:e(i(.5,14))}),reveal:d({kind:e(s),radius:e(i(1,14)),duration:e(C)}),mode:d({kind:e(s),to:e(s)})}},X=d({air:g,ground:g,attributes:b(h(...F),1,4),units:g}),H=k("Aura",{radius:e(i(1,10)),affects:e(h("allies","enemies","all")),status:e(I),only:X}),J=k("Ability",{name:e(s),desc:e(s),target:e(h("self","point","unit","ally","enemy")),range:p(f.abilityRange),energy:p(f.abilityEnergy),cooldown:p(f.abilityCooldown),hp:i(1,200),only:X,effect:e(S),research:s,autocast:g}),R=i(-16,16),v={t:"tuple",of:[R,R]},U={part:s,fill:{t:"paint"},stroke:{t:"paint"},width:i(.01,5)},te=(n,t)=>Object.fromEntries(Object.entries(t).map(([r,a])=>[r,{...a,name:n}])),re=k("CurveSegment",{cp1:e(v),cp2:v,to:e(v)}),ae={t:"tagged",tag:"shape",name:"Shape",variants:te("PartBase",{circle:d({shape:e(s),...U,x:e(R),y:e(R),r:e(i(.01,16))}),ellipse:d({shape:e(s),...U,x:e(R),y:e(R),rx:e(i(.01,16)),ry:e(i(.01,16)),rotate:i(-360,360)}),rect:d({shape:e(s),...U,x:e(R),y:e(R),w:e(i(.01,32)),h:e(i(.01,32)),round:i(0,1),rotate:i(-360,360)}),poly:d({shape:e(s),...U,points:e(b(v,3,24))}),line:d({shape:e(s),...U,from:e(v),to:e(v)}),curve:d({shape:e(s),...U,start:e(v),segments:e(b(re,1,16)),closed:g})})},D=k("Track",{part:e(s),period:e(i(.1,10)),keys:e(b(k("Keyframe",{t:e(i(0,1)),dx:i(-.5,.5),dy:i(-.5,.5),rotate:i(-360,360),scale:i(.05,2.5),alpha:i(0,1)}),2,E.keysPerTrack))}),O=k("Sprite",{parts:e(b(ae,1,E.parts)),scale:i(.1,2),anim:d({idle:b(D,0,E.tracksPerAnim),move:b(D,0,E.tracksPerAnim),attack:b(D,0,E.tracksPerAnim),death:b(D,0,E.tracksPerAnim)})}),Q=k("Mode",{name:e(s),switchTime:e(i(0,10)),speed:p(f.speed),armor:p(f.armor),weapons:b(N,0,3),air:g,hidden:g,art:O}),ie=k("Tone",{wave:e(h("sine","square","saw","triangle","noise")),freq:{t:"numOrPair",min:M.freq[0],max:M.freq[1]},duration:e(i(.01,M.duration)),delay:i(0,1.5),attack:i(0,1),gain:i(0,1),filter:d({type:e(h("lowpass","highpass","bandpass")),freq:e(i(20,12e3))})}),W=b(ie,1,M.tones),G=k("Sounds",{attack:W,death:W,ready:W,ability:{t:"record",of:W}}),oe=k("UnitDef",{name:e(s),desc:e(s),tier:e(i(1,3,!0)),from:s,morphFrom:s,mergeFrom:b(s,2,4),requires:b(s),supply:e(i(0,8)),hp:e(p(f.hp)),armor:e(p(f.armor)),shields:p(f.shields),energy:d({max:e(p(f.energyMax)),start:e(i(0,250))}),speed:e(p(f.speed)),sight:e(p(f.sight)),size:e(h("small","medium","large","massive")),air:g,attributes:e(b(h(...F),0,4)),weapons:b(N,0,3),abilities:{t:"record",of:J},modes:{t:"record",of:Q},onDeath:S,invulnerable:g,aura:H,cargo:i(f.cargo[0],f.cargo[1],!0),detector:g,cloaked:g,worker:g,hangar:d({unit:e(s),max:e(i(1,8,!0)),build:e(i(1,60)),range:e(i(3,12))}),gas:h("none","low","normal","high","only"),limit:i(f.limit[0],f.limit[1],!0),art:e(O),sound:G}),se=k("BuildingDef",{name:e(s),desc:e(s),role:e(h("townhall","supply","gas","production","tech","research","defense","utility")),footprint:e(h("small","medium","large")),techLevel:i(2,3,!0),upgradeOf:s,requires:b(s),trains:b(s),hp:e(i(1,3e3)),armor:e(p(f.armor)),shields:p(f.shields),weapons:b(N,0,2),aura:H,detector:g,cargo:i(1,8,!0),field:i(2,10),spread:i(2,14),gas:h("none","low","normal","high","only"),art:e(O),sound:G}),le=k("ResearchDef",{name:e(s),desc:e(s),at:e(s),tier:e(i(1,3,!0)),requires:b(s),unit:e(s),stats:d({hp:i(1,300),armor:i(1,3),shields:i(1,200),speed:i(.1,2),sight:i(1,4),range:i(.5,3)}),unlocks:s}),de=k("RaceDef",{id:e(s),name:e(s),desc:e(s),theme:e(s),emblem:O,mechanics:e(k("RaceMechanics",{build:e(h("construct","summon","morph")),production:e(h("queue","eggs")),placement:e(h("anywhere","field","ground")),sustain:e(h("repair","shields","regenerate"))})),worker:e(s),townhall:e(s),units:e({t:"record",of:{t:"lazy",get:()=>({t:"boolean"})}}),buildings:e({t:"record",of:{t:"lazy",get:()=>({t:"boolean"})}}),research:e({t:"record",of:{t:"lazy",get:()=>({t:"boolean"})}})}),ue={hitpoints:"hp",health:"hp",life:"hp",maxhp:"hp",hit_points:"hp",shield:"shields",mana:"energy",movespeed:"speed",movementspeed:"speed",move_speed:"speed",vision:"sight",sightrange:"sight",los:"sight",defense:"armor",armour:"armor",food:"supply",pop:"supply",population:"supply",weapon:"weapons",attack:"weapons",attacks:"weapons",skills:"abilities",spells:"abilities",ability:"abilities",spell:"abilities",description:"desc",producedby:"from",trainedat:"from",builtfrom:"from",requirements:"requires",prerequisites:"requires",sprite:"art",graphics:"art",sounds:"sound",sfx:"sound",dmg:"damage",attackrange:"range",cd:"cooldown",attackspeed:"cooldown",target:"targets",aoe:"splash",radius:"r",color:"fill",colour:"fill"},K={cost:"costs are computed from the unit's stats, weapons, abilities and tier (that is how balance works).",minerals:"the mineral cost is computed from the unit's strength.",gas:'is the gas share ("none" | "low" | "normal" | "high"), not an amount.',price:"prices are computed from the unit's strength.",buildtime:"build time is computed from the unit's price.",buildTime:"build time is computed from the unit's price.",time:"build time is computed from the unit's price."},x=n=>typeof n=="string"?`'${n}'`:Array.isArray(n)?"an array":n===null?"null":typeof n=="object"?"an object":`${typeof n} ${String(n)}`,P=n=>{switch(n.t){case"number":return"a number";case"string":return"a string";case"boolean":return"true or false";case"enum":return`one of ${n.values.map(t=>`'${t}'`).join(", ")}`;case"array":case"tuple":return"an array";case"numOrPair":return"a number or [start, end]";case"paint":return"a colour like '#a0522d' or 'team' / 'team-dark' / 'team-light'";default:return"an object"}};function A(n,t,r,a,o,u){const y=o.length?o.map(c=>typeof c=="number"?`[${c}]`:c).join(".").replace(/\.\[/g,"["):u,m=`'${y}' in ${u}`;switch(t.t){case"lazy":return A(n,t.get(),r,a,o,u);case"number":{if(typeof n!="number"||!Number.isFinite(n))return r.error("SW1002",a,o,`${m} must be a number, got ${x(n)}.`,typeof n=="string"&&n.trim()!==""&&!Number.isNaN(Number(n))?`Write ${Number(n)} without quotes.`:`Use a number${t.min!==void 0?` between ${t.min} and ${t.max}`:""}.`);if(t.int&&!Number.isInteger(n))return r.error("SW1003",a,o,`${m} must be a whole number, got ${n}.`,`Use ${Math.round(n)}.`);if(t.min!==void 0&&n<t.min||t.max!==void 0&&n>t.max){const c=n<(t.min??-1/0)?t.min:t.max;return r.error("SW1003",a,o,`${m} is ${n}; allowed range is ${t.min} to ${t.max}.`,`Use ${c} (the ${n<c?"minimum":"maximum"}) or a value in range.`)}return}case"string":return typeof n!="string"?r.error("SW1002",a,o,`${m} must be a string, got ${x(n)}.`,"Write it in quotes."):t.nonEmpty&&!n.trim()?r.error("SW1006",a,o,`${m} must not be empty.`,`Write a short ${o.at(-1)==="desc"?"description":"value"}.`):void 0;case"boolean":return typeof n!="boolean"?r.error("SW1002",a,o,`${m} must be true or false, got ${x(n)}.`):void 0;case"enum":return typeof n!="string"||!t.values.includes(n)?r.error("SW1005",a,o,`${m} is ${x(n)}, which isn't allowed.`,typeof n=="string"?L(n,[...t.values],"Allowed values"):`Use ${P(t)}.`):void 0;case"paint":{const c=l=>typeof l=="string"&&(/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(l)||["team","team-dark","team-light"].includes(l));if(c(n))return;if(n&&typeof n=="object"&&!Array.isArray(n)){const l=n,w=()=>{if(!Array.isArray(l.stops)||l.stops.length!==2){r.error("SW1002",a,[...o,"stops"],`'stops' in ${u} must be [startColour, endColour].`);return}l.stops.forEach(($,B)=>{c($)||r.error("SW4003",a,[...o,"stops",B],`Gradient stop ${B} in ${u} is ${x($)}, not a colour.`,`Use ${P(t)}.`)})};if(l.kind==="linear"){A(n,d({kind:e(s),from:e(v),to:e(v),stops:e(b(s,2,2))}),r,a,o,u),w();return}if(l.kind==="radial"){A(n,d({kind:e(s),x:e(R),y:e(R),r:e(i(.01,16)),stops:e(b(s,2,2))}),r,a,o,u),w();return}}return r.error("SW4003",a,o,`${m} is ${x(n)}, not a colour or gradient.`,`Use ${P(t)}, or linearGradient / radialGradient.`)}case"numOrPair":if(typeof n=="number")return A(n,i(t.min,t.max),r,a,o,u);if(Array.isArray(n)&&n.length===2){n.forEach((c,l)=>A(c,i(t.min,t.max),r,a,[...o,l],u));return}return r.error("SW1002",a,o,`${m} must be ${P(t)}, got ${x(n)}.`);case"tuple":if(!Array.isArray(n)||n.length!==t.of.length)return r.error("SW1002",a,o,`${m} must be an array of ${t.of.length} values, got ${x(n)}.`,"Write it as [x, y].");t.of.forEach((c,l)=>A(n[l],c,r,a,[...o,l],u));return;case"array":if(!Array.isArray(n))return r.error("SW1002",a,o,`${m} must be an array, got ${x(n)}.`,"Wrap it in [ ].");if(t.min!==void 0&&n.length<t.min)return r.error("SW1007",a,o,`${m} needs at least ${t.min} item${t.min===1?"":"s"}, has ${n.length}.`);if(t.max!==void 0&&n.length>t.max)return r.error("SW1007",a,o,`${m} has ${n.length} items; the maximum is ${t.max}.`,`Remove ${n.length-t.max}.`);n.forEach((c,l)=>A(c,t.of,r,a,[...o,l],u));return;case"record":if(!n||typeof n!="object"||Array.isArray(n))return r.error("SW1002",a,o,`${m} must be an object, got ${x(n)}.`);for(const[c,l]of Object.entries(n))t.of.t==="lazy"&&t.of.get().t==="boolean"||A(l,t.of,r,a,[...o,c],u);return;case"tagged":{if(!n||typeof n!="object")return r.error("SW1002",a,o,`${m} must be an object with '${t.tag}', got ${x(n)}.`);const c=n[t.tag],l=typeof c=="string"?t.variants[c]:void 0;return l?A(n,l,r,a,o,u):r.error("SW1005",a,[...o,t.tag],`${m} has ${t.tag} ${x(c)}, which isn't allowed.`,L(String(c),Object.keys(t.variants),`Allowed ${t.tag} values`))}case"object":{if(!n||typeof n!="object"||Array.isArray(n))return r.error("SW1002",a,o,`${m} must be an object, got ${x(n)}.`,"Write it as { ... }.");const c=n;for(const[l,w]of Object.entries(t.fields)){if(c[l]===void 0){w.required&&r.error("SW1001",a,o,`${o.length?m:u} is missing required field '${l}'.`,`Add ${l}: <${P(w.spec)}>.`);continue}A(c[l],w.spec,r,a,[...o,l],u)}for(const l of Object.keys(c)){if(l in t.fields)continue;const w=`${o.length?`'${y}' of `:""}${u}`;if(K[l]&&"tier"in t.fields){r.error("SW1008",a,[...o,l],`'${l}' can't be set on ${w}: ${K[l]}`,`Remove '${l}'. Run 'slop check --prices' to see the computed value.`);continue}const $=ue[l.toLowerCase()],B=$&&$ in t.fields?`Did you mean '${$}'?`:L(l,Object.keys(t.fields),"Known fields");r.error("SW1004",a,[...o,l],`Unknown field '${l}' in ${w}.`,B)}return}}}function ye(n){const t={};let r=null,a=null,o=null;const u=y=>{r&&o&&((t[r]??={})[y]=o),o=null};for(const y of n.split(`
`)){const m=y.trim(),c=/^(?:export )?(?:interface|type) (\w+)/.exec(y);if(c){r=c[1],o=null;continue}if(a){const $=m.includes("*/");a.push(m.replace(/\*\/.*$/,"").replace(/^\*\s?/,"")),$&&(o=a.join(" ").replace(/\s+/g," ").trim(),a=null);continue}if(m.startsWith("/**")){const $=m.slice(3);$.includes("*/")?o=$.replace(/\*\/.*$/,"").trim():a=[$.trim()];continue}const l=/^ {2}(\w+)\??:/.exec(y);l&&u(l[1]);const w=/^ {2}\| \(?(?:\w+ & )?\{ (?:kind|shape): '(\w+)'/.exec(y);w&&u(w[1]),y.startsWith("}")&&(r=null)}return t}const T=n=>n.t==="lazy"?T(n.get()):n;function _(n,t){const r=T(n);return r.t==="object"?r:r.t==="tagged"&&typeof t=="string"&&r.variants[t]||null}function ce(n,t,r){const a=T(n);switch(a.t){case"array":return a.of;case"tuple":return a.of[Number(t)];case"record":return a.of;case"numOrPair":return{t:"number",min:a.min,max:a.max};default:return a.t==="tagged"&&t===a.tag?{t:"enum",values:Object.keys(a.variants)}:_(a,r)?.fields[String(t)]?.spec}}const q=n=>String(+n.toFixed(3));function j(n,t=0){const r=T(n);switch(r.t){case"number":return`${r.int?"whole number":"number"}${r.min!==void 0&&r.max!==void 0?` ${q(r.min)}..${q(r.max)}`:""}`;case"string":return"string";case"boolean":return"boolean";case"enum":return r.values.map(a=>`'${a}'`).join(" | ");case"array":{const a=r.max!==void 0?` (${r.min?`${r.min}..`:"max "}${r.max})`:"",o=j(r.of,t+1);return`${o.includes(" | ")?`(${o})`:o}[]${a}`}case"tuple":return`[${r.of.map(a=>j(a,t+1)).join(", ")}]`;case"record":return`{ [id]: ${j(r.of,t+1)} }`;case"numOrPair":return`number ${q(r.min)}..${q(r.max)} or [start, end]`;case"paint":return"'#rrggbb' | 'team' | 'team-dark' | 'team-light' | gradient";case"tagged":return r.name??`{ ${r.tag}: ... }`;case"object":return r.name?r.name:t>1?"{ ... }":`{ ${Object.entries(r.fields).map(([a,o])=>`${a}${o.required?"":"?"}: ${j(o.spec,t+1)}`).join("; ")} }`;default:return"unknown"}}function ke(n,t,r){const a=_(n,r);return a?Object.entries(a.fields).map(([o,u])=>({key:o,spec:u.spec,required:!!u.required,type:j(u.spec),doc:a.name&&t[a.name]?.[o]||void 0})):[]}function we(n,t,r,a){let o=n,u,y=r;for(const m of t){if(!o)return;const c=T(o),l=c.t==="tagged"?y?.[c.tag]:void 0,w=_(c,l);u=w?.name&&a[w.name]?.[m]||void 0,o=ce(c,m,l),y=y&&typeof y=="object"?y[m]:void 0}return o&&{spec:o,type:j(o),doc:u}}function xe(n,t,r){const a=T(n);return a.t==="tagged"&&a.name?r[a.name]?.[t]:void 0}function z(n){const t=T(n);switch(t.t){case"number":return t.min!==void 0&&t.max!==void 0?t.min>0?t.min:Math.min(1,t.max):0;case"string":return"new";case"boolean":return!0;case"enum":return t.values[0];case"array":return Array.from({length:t.min??0},()=>z(t.of));case"tuple":return t.of.map(z);case"record":return{};case"numOrPair":return t.min;case"paint":return"team";case"tagged":{const[r,a]=Object.entries(t.variants)[0];return{...z(a),[t.tag]:r}}case"object":return Object.fromEntries(Object.entries(t.fields).filter(([,r])=>r.required).map(([r,a])=>[r,z(a.spec)]));default:return null}}const $e=[{title:"Unit",spec:oe},{title:"Weapon",spec:N},{title:"Ability",spec:J},{title:"Effect",spec:S},{title:"Status",spec:I},{title:"Aura",spec:H},{title:"Mode",spec:Q},{title:"Sprite",spec:O},{title:"Sounds",spec:G},{title:"Building",spec:se},{title:"Research",spec:le},{title:"Race",spec:de}],Se=`// The Slop War content contract. Everything a race, unit or building can be is described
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

export type ProjectileLook = 'bullet' | 'shell' | 'spit' | 'feather' | 'bubble' | 'spike' | 'orb' | 'beam' | 'pea' | 'firepea';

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
  /** Negative \`amount\` drains energy; \`damage\` then hurts the target per point actually drained (Feedback). */
  | { kind: 'energy'; amount: number; damage?: number }
  /** Positive \`amount\` restores shields; negative strips them without touching health (EMP). */
  | { kind: 'shields'; amount: number }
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
// for a building, its footprint spans -1..1 in x and y and the art must stay inside it. A unit must stay within 1.6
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
  /** Grows from 2 to 4 units (any mix, repeats allowed) merging within 4 tiles of each other; pays the difference. */
  mergeFrom?: readonly U[];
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
  /** Can't be targeted, damaged or affected. Summon-only units with a \`duration\` (e.g. a steerable blast whose \`onDeath\` fires when its time runs out). */
  invulnerable?: boolean;
  /** Continuous status aura around this unit. */
  aura?: Aura;
  /** Transport capacity in slots (small 1, medium 2, large 4). */
  cargo?: number;
  /** Carrier: grows up to \`max\` drones of the summon-only air unit \`unit\`, one every \`build\` seconds, for free.
   * The carrier itself can't attack (no weapons): its drones launch at enemies within \`range\` tiles, circle and
   * shoot them (drones with a melee weapon slash through them in passes instead), then fly back to dock. Lost drones regrow. Tier 2+. */
  hangar?: { unit: U; max: number; build: number; range: number };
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
`;export{J as A,fe as B,$e as C,pe as I,he as R,me as T,oe as U,N as W,ge as a,be as b,de as c,se as d,le as e,xe as f,ke as g,Z as h,we as i,z as j,j as k,ce as l,ye as p,T as r,L as s,Se as t,A as v};
