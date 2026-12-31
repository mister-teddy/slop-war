const ge={1:{supply:[.5,2],sizes:["small","medium"],premium:0,abilities:1,effects:{summon:!1,control:!1,stun:!1,wall:!1},earliest:120},2:{supply:[1,4],sizes:["small","medium","large"],premium:.15,abilities:2,effects:{summon:!0,control:!1,stun:!0,wall:!0},earliest:300},3:{supply:[2,8],sizes:["medium","large","massive"],premium:.3,abilities:3,effects:{summon:!0,control:!0,stun:!0,wall:!0},earliest:540}},te={hp:[1,1500],armor:[0,5],shields:[0,1e3],energyMax:[25,250],speed:[0,6],sight:[2,14],weaponRange:[.1,14],weaponCooldown:[.1,30],weaponDamage:[1,300],weaponHits:[1,8],splashRadius:[.25,3],cargo:[1,16],limit:[1,3],abilityRange:[0,14],abilityEnergy:[0,250],abilityCooldown:[0,300],effectRadius:[.25,6],effectDuration:[.1,60]},he={townhall:{minerals:400,gas:0,time:71,supply:15},supply:{minerals:100,gas:0,time:21,supply:8},gas:{minerals:75,gas:0,time:21},production:{minerals:150,gas:0,time:46},research:{minerals:125,gas:0,time:25},utility:{minerals:100,gas:50,time:30}},be={2:{minerals:150,gas:100,time:57},3:{minerals:200,gas:150,time:71}},pe={1:{minerals:100,gas:100,time:60},2:{minerals:150,gas:150,time:80},3:{minerals:200,gas:200,time:100}},ye={small:[200,800],medium:[500,1500],large:[1e3,2500]},E={parts:64,tracksPerAnim:8,keysPerTrack:12},N={tones:6,duration:2,freq:[20,8e3]};class ke{list=[];add(t,r,i,s,u,w){const m={code:t,severity:r,message:u,path:s};i&&(m.owner=i),w&&(m.fix=w),this.list.push(m)}error(t,r,i,s,u){this.add(t,"error",r,i,s,u)}warn(t,r,i,s,u){this.add(t,"warning",r,i,s,u)}info(t,r,i,s){this.add(t,"info",r,i,s)}get errors(){return this.list.filter(t=>t.severity==="error").length}}function re(n,t){let r,i=1/0;for(const s of t){const u=ie(n.toLowerCase(),s.toLowerCase());u<i&&(i=u,r=s)}return r!==void 0&&i<=Math.max(2,Math.floor(n.length/3))?r:void 0}function ie(n,t){const r=Array.from({length:n.length+1},(i,s)=>[s,...Array(t.length).fill(0)]);for(let i=1;i<=t.length;i++)r[0][i]=i;for(let i=1;i<=n.length;i++)for(let s=1;s<=t.length;s++)r[i][s]=Math.min(r[i-1][s]+1,r[i][s-1]+1,r[i-1][s-1]+(n[i-1]===t[s-1]?0:1));return r[n.length][t.length]}function H(n,t,r){const i=re(n,t),s=t.length?`${r}: ${t.join(", ")}.`:`There are no ${r}.`;return i?`Did you mean '${i}'? ${s}`:s}const Y={units:"unit",buildings:"building",research:"research"},a=(n,t,r=!1)=>({t:"number",...n!==void 0&&{min:n},...t!==void 0&&{max:t},int:r}),p=n=>a(n[0],n[1]),o={t:"string",nonEmpty:!0},h={t:"boolean"},k=n=>({t:"ref",to:n}),g=(...n)=>({t:"enum",values:n}),b=(n,t,r)=>({t:"array",of:n,...t!==void 0&&{min:t},...r!==void 0&&{max:r}}),l=n=>({t:"object",fields:Object.fromEntries(Object.entries(n).map(([t,r])=>[t,Array.isArray(r)?{spec:r[0],required:!0}:{spec:r}]))}),e=n=>[n,"required"],y=(n,t)=>({...l(t),name:n}),G=["light","armored","bio","mech","massive","psionic"],X=Object.keys({bullet:1,shell:1,spit:1,feather:1,bubble:1,spike:1,orb:1,beam:1,pea:1,firepea:1}),f=te,J=l(Object.fromEntries([...G,"structure"].map(n=>[n,a(0,200)]))),F=y("Status",{speed:a(-.9,1),attackSpeed:a(-.9,1),damage:a(-.9,1),armor:a(-5,5),root:h,stun:h,blind:h,cloak:h,dot:a(0,100),hot:a(0,100),control:h,taunt:h}),L=y("Weapon",{name:e(o),damage:e(p(f.weaponDamage)),hits:a(f.weaponHits[0],f.weaponHits[1],!0),cooldown:e(p(f.weaponCooldown)),range:e(p(f.weaponRange)),minRange:a(.5,8),suicide:h,targets:e(g("ground","air","both")),bonus:J,splash:l({radius:e(p(f.splashRadius)),falloff:g("none","linear"),friendly:h}),line:l({width:e(a(.2,2.5))}),cone:l({arc:e(a(15,180)),friendly:h}),bounce:l({count:e(a(1,5,!0)),range:e(a(1,6)),decay:a(.2,1)}),slow:l({amount:e(a(.05,.75)),duration:e(a(.1,10))}),onHit:l({status:e(F),duration:e(a(.1,15))}),fireWhileMoving:h,projectile:l({speed:e(a(1,40)),look:e(g(...X))})}),B=p(f.effectDuration),A={t:"tagged",tag:"kind",name:"Effect",variants:{damage:l({kind:e(o),amount:e(a(1,500)),bonus:J}),heal:l({kind:e(o),amount:e(a(1,500))}),barrier:l({kind:e(o),amount:e(a(1,500)),duration:e(B)}),energy:l({kind:e(o),amount:e(a(-200,200)),damage:a(.1,3)}),shields:l({kind:e(o),amount:e(a(-500,500))}),status:l({kind:e(o),status:e(F),duration:e(B)}),area:l({kind:e(o),radius:e(p(f.effectRadius)),affects:e(g("enemies","allies","all")),effect:e({t:"lazy",get:()=>A})}),cone:l({kind:e(o),radius:e(a(1,10)),arc:e(a(15,180)),affects:e(g("enemies","allies","all")),effect:e({t:"lazy",get:()=>A})}),line:l({kind:e(o),length:e(a(1,12)),width:e(a(.2,3)),affects:e(g("enemies","allies","all")),effect:e({t:"lazy",get:()=>A})}),zone:l({kind:e(o),radius:e(p(f.effectRadius)),duration:e(a(.5,30)),every:a(.2,5),affects:e(g("enemies","allies","all")),effect:e({t:"lazy",get:()=>A})}),wall:l({kind:e(o),radius:e(a(.5,2.5)),duration:e(a(1,20))}),delay:l({kind:e(o),seconds:e(a(.1,10)),effect:e({t:"lazy",get:()=>A})}),projectile:l({kind:e(o),speed:e(a(1,40)),look:e(g(...X)),effect:e({t:"lazy",get:()=>A})}),channel:l({kind:e(o),duration:e(B),every:e(a(.1,5)),effect:e({t:"lazy",get:()=>A}),leash:a(1,16)}),sequence:l({kind:e(o),effects:e(b({t:"lazy",get:()=>A},1,6))}),summon:l({kind:e(o),unit:e(k("units")),count:e(a(1,8,!0)),duration:B}),pull:l({kind:e(o),distance:e(a(.5,12))}),push:l({kind:e(o),distance:e(a(.5,12))}),blink:l({kind:e(o),distance:e(a(.5,14))}),reveal:l({kind:e(o),radius:e(a(1,14)),duration:e(B)}),mode:l({kind:e(o),to:e(o)})}},Q=l({air:h,ground:h,attributes:b(g(...G),1,4),units:h}),_=y("Aura",{radius:e(a(1,10)),affects:e(g("allies","enemies","all")),status:e(F),only:Q}),Z=y("Ability",{name:e(o),desc:e(o),target:e(g("self","point","unit","ally","enemy")),range:p(f.abilityRange),energy:p(f.abilityEnergy),cooldown:p(f.abilityCooldown),hp:a(1,200),only:Q,effect:e(A),research:k("research"),autocast:h}),T=a(-16,16),v={t:"tuple",of:[T,T]},j={part:o,fill:{t:"paint"},stroke:{t:"paint"},width:a(.01,5)},ae=(n,t)=>Object.fromEntries(Object.entries(t).map(([r,i])=>[r,{...i,name:n}])),se=y("CurveSegment",{cp1:e(v),cp2:v,to:e(v)}),oe={t:"tagged",tag:"shape",name:"Shape",variants:ae("PartBase",{circle:l({shape:e(o),...j,x:e(T),y:e(T),r:e(a(.01,16))}),ellipse:l({shape:e(o),...j,x:e(T),y:e(T),rx:e(a(.01,16)),ry:e(a(.01,16)),rotate:a(-360,360)}),rect:l({shape:e(o),...j,x:e(T),y:e(T),w:e(a(.01,32)),h:e(a(.01,32)),round:a(0,1),rotate:a(-360,360)}),poly:l({shape:e(o),...j,points:e(b(v,3,24))}),line:l({shape:e(o),...j,from:e(v),to:e(v)}),curve:l({shape:e(o),...j,start:e(v),segments:e(b(se,1,16)),closed:h})})},z=y("Track",{part:e(o),period:e(a(.1,10)),keys:e(b(y("Keyframe",{t:e(a(0,1)),dx:a(-.5,.5),dy:a(-.5,.5),rotate:a(-360,360),scale:a(.05,2.5),alpha:a(0,1)}),2,E.keysPerTrack))}),W=y("Sprite",{view:g("top","side"),parts:e(b(oe,1,E.parts)),scale:a(.1,2),anim:l({idle:b(z,0,E.tracksPerAnim),move:b(z,0,E.tracksPerAnim),attack:b(z,0,E.tracksPerAnim),death:b(z,0,E.tracksPerAnim)})}),ee=y("Mode",{name:e(o),switchTime:e(a(0,10)),speed:p(f.speed),armor:p(f.armor),weapons:b(L,0,3),air:h,hidden:h,art:W}),le=y("Tone",{wave:e(g("sine","square","saw","triangle","noise")),freq:{t:"numOrPair",min:N.freq[0],max:N.freq[1]},duration:e(a(.01,N.duration)),delay:a(0,1.5),attack:a(0,1),gain:a(0,1),filter:l({type:e(g("lowpass","highpass","bandpass")),freq:e(a(20,12e3))})}),M=b(le,1,N.tones),K=y("Sounds",{attack:M,death:M,ready:M,ability:{t:"record",of:M}}),de=y("UnitDef",{name:e(o),desc:e(o),tier:e(a(1,3,!0)),from:k("buildings"),morphFrom:k("units"),mergeFrom:b(k("units"),2,4),requires:b(k("buildings")),supply:e(a(0,8)),hp:e(p(f.hp)),armor:e(p(f.armor)),shields:p(f.shields),energy:l({max:e(p(f.energyMax)),start:e(a(0,250))}),speed:e(p(f.speed)),sight:e(p(f.sight)),size:e(g("small","medium","large","massive")),air:h,attributes:e(b(g(...G),0,4)),weapons:b(L,0,3),abilities:{t:"record",of:Z},modes:{t:"record",of:ee},onDeath:A,invulnerable:h,aura:_,cargo:a(f.cargo[0],f.cargo[1],!0),detector:h,cloaked:h,worker:h,hangar:l({unit:e(k("units")),max:e(a(1,8,!0)),build:e(a(1,60)),range:e(a(3,12))}),gas:g("none","low","normal","high","only"),limit:a(f.limit[0],f.limit[1],!0),art:e(W),sound:K}),ue=y("BuildingDef",{name:e(o),desc:e(o),role:e(g("townhall","supply","gas","production","tech","research","defense","utility")),footprint:e(g("small","medium","large")),techLevel:a(2,3,!0),upgradeOf:k("buildings"),requires:b(k("buildings")),trains:b(k("units")),hp:e(a(1,3e3)),armor:e(p(f.armor)),shields:p(f.shields),weapons:b(L,0,2),aura:_,detector:h,cargo:a(1,8,!0),field:a(2,10),spread:a(2,14),gas:g("none","low","normal","high","only"),art:e(W),sound:K}),ce=y("ResearchDef",{name:e(o),desc:e(o),at:e(k("buildings")),tier:e(a(1,3,!0)),requires:b(k("buildings")),unit:e(k("units")),stats:l({hp:a(1,300),armor:a(1,3),shields:a(1,200),speed:a(.1,2),sight:a(1,4),range:a(.5,3)}),unlocks:o}),me=y("RaceDef",{id:e(o),name:e(o),desc:e(o),theme:e(o),emblem:e(W),mechanics:e(y("RaceMechanics",{build:e(g("construct","summon","morph")),production:e(g("queue","eggs")),placement:e(g("anywhere","field","ground")),sustain:e(g("repair","shields","regenerate"))})),worker:e(k("units")),townhall:e(k("buildings")),units:e({t:"record",of:{t:"lazy",get:()=>({t:"boolean"})}}),buildings:e({t:"record",of:{t:"lazy",get:()=>({t:"boolean"})}}),research:e({t:"record",of:{t:"lazy",get:()=>({t:"boolean"})}})}),fe={hitpoints:"hp",health:"hp",life:"hp",maxhp:"hp",hit_points:"hp",shield:"shields",mana:"energy",movespeed:"speed",movementspeed:"speed",move_speed:"speed",vision:"sight",sightrange:"sight",los:"sight",defense:"armor",armour:"armor",food:"supply",pop:"supply",population:"supply",weapon:"weapons",attack:"weapons",attacks:"weapons",skills:"abilities",spells:"abilities",ability:"abilities",spell:"abilities",description:"desc",producedby:"from",trainedat:"from",builtfrom:"from",requirements:"requires",prerequisites:"requires",sprite:"art",graphics:"art",sounds:"sound",sfx:"sound",dmg:"damage",attackrange:"range",cd:"cooldown",attackspeed:"cooldown",target:"targets",aoe:"splash",radius:"r",color:"fill",colour:"fill"},V={cost:"costs are computed from the unit's stats, weapons, abilities and tier (that is how balance works).",minerals:"the mineral cost is computed from the unit's strength.",gas:'is the gas share ("none" | "low" | "normal" | "high"), not an amount.',price:"prices are computed from the unit's strength.",buildtime:"build time is computed from the unit's price.",buildTime:"build time is computed from the unit's price.",time:"build time is computed from the unit's price."},x=n=>typeof n=="string"?`'${n}'`:Array.isArray(n)?"an array":n===null?"null":typeof n=="object"?"an object":`${typeof n} ${String(n)}`,C=n=>{switch(n.t){case"number":return"a number";case"string":return"a string";case"ref":return`the id of a ${Y[n.to]}`;case"boolean":return"true or false";case"enum":return`one of ${n.values.map(t=>`'${t}'`).join(", ")}`;case"array":case"tuple":return"an array";case"numOrPair":return"a number or [start, end]";case"paint":return"a colour like '#a0522d' or 'team' / 'team-dark' / 'team-light'";case"lazy":return C(n.get());case"object":case"record":case"tagged":return"an object";default:return n}};function R(n,t,r,i,s,u){const w=s.length?s.map(c=>typeof c=="number"?`[${c}]`:c).join(".").replace(/\.\[/g,"["):u,m=`'${w}' in ${u}`;switch(t.t){case"lazy":return R(n,t.get(),r,i,s,u);case"number":{if(typeof n!="number"||!Number.isFinite(n))return r.error("SW1002",i,s,`${m} must be a number, got ${x(n)}.`,typeof n=="string"&&n.trim()!==""&&!Number.isNaN(Number(n))?`Write ${Number(n)} without quotes.`:`Use a number${t.min!==void 0?` between ${t.min} and ${t.max}`:""}.`);if(t.int&&!Number.isInteger(n))return r.error("SW1003",i,s,`${m} must be a whole number, got ${n}.`,`Use ${Math.round(n)}.`);if(t.min!==void 0&&n<t.min||t.max!==void 0&&n>t.max){const c=n<(t.min??-1/0)?t.min:t.max;return r.error("SW1003",i,s,`${m} is ${n}; allowed range is ${t.min} to ${t.max}.`,`Use ${c} (the ${n<c?"minimum":"maximum"}) or a value in range.`)}return}case"string":case"ref":return typeof n!="string"?r.error("SW1002",i,s,`${m} must be a string, got ${x(n)}.`,"Write it in quotes."):(t.t==="ref"||t.nonEmpty)&&!n.trim()?r.error("SW1006",i,s,`${m} must not be empty.`,`Write a short ${s.at(-1)==="desc"?"description":"value"}.`):void 0;case"boolean":return typeof n!="boolean"?r.error("SW1002",i,s,`${m} must be true or false, got ${x(n)}.`):void 0;case"enum":return typeof n!="string"||!t.values.includes(n)?r.error("SW1005",i,s,`${m} is ${x(n)}, which isn't allowed.`,typeof n=="string"?H(n,[...t.values],"Allowed values"):`Use ${C(t)}.`):void 0;case"paint":{const c=d=>typeof d=="string"&&(/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(d)||["team","team-dark","team-light"].includes(d));if(c(n))return;if(n&&typeof n=="object"&&!Array.isArray(n)){const d=n,S=()=>{if(!Array.isArray(d.stops)||d.stops.length!==2){r.error("SW1002",i,[...s,"stops"],`'stops' in ${u} must be [startColour, endColour].`);return}d.stops.forEach(($,q)=>{c($)||r.error("SW4003",i,[...s,"stops",q],`Gradient stop ${q} in ${u} is ${x($)}, not a colour.`,`Use ${C(t)}.`)})};if(d.kind==="linear"){R(n,l({kind:e(o),from:e(v),to:e(v),stops:e(b(o,2,2))}),r,i,s,u),S();return}if(d.kind==="radial"){R(n,l({kind:e(o),x:e(T),y:e(T),r:e(a(.01,16)),stops:e(b(o,2,2))}),r,i,s,u),S();return}}return r.error("SW4003",i,s,`${m} is ${x(n)}, not a colour or gradient.`,`Use ${C(t)}, or linearGradient / radialGradient.`)}case"numOrPair":if(typeof n=="number")return R(n,a(t.min,t.max),r,i,s,u);if(Array.isArray(n)&&n.length===2){n.forEach((c,d)=>R(c,a(t.min,t.max),r,i,[...s,d],u));return}return r.error("SW1002",i,s,`${m} must be ${C(t)}, got ${x(n)}.`);case"tuple":if(!Array.isArray(n)||n.length!==t.of.length)return r.error("SW1002",i,s,`${m} must be an array of ${t.of.length} values, got ${x(n)}.`,"Write it as [x, y].");t.of.forEach((c,d)=>R(n[d],c,r,i,[...s,d],u));return;case"array":if(!Array.isArray(n))return r.error("SW1002",i,s,`${m} must be an array, got ${x(n)}.`,"Wrap it in [ ].");if(t.min!==void 0&&n.length<t.min)return r.error("SW1007",i,s,`${m} needs at least ${t.min} item${t.min===1?"":"s"}, has ${n.length}.`);if(t.max!==void 0&&n.length>t.max)return r.error("SW1007",i,s,`${m} has ${n.length} items; the maximum is ${t.max}.`,`Remove ${n.length-t.max}.`);n.forEach((c,d)=>R(c,t.of,r,i,[...s,d],u));return;case"record":if(!n||typeof n!="object"||Array.isArray(n))return r.error("SW1002",i,s,`${m} must be an object, got ${x(n)}.`);for(const[c,d]of Object.entries(n))t.of.t==="lazy"&&t.of.get().t==="boolean"||R(d,t.of,r,i,[...s,c],u);return;case"tagged":{if(!n||typeof n!="object")return r.error("SW1002",i,s,`${m} must be an object with '${t.tag}', got ${x(n)}.`);const c=n[t.tag],d=typeof c=="string"?t.variants[c]:void 0;return d?R(n,d,r,i,s,u):r.error("SW1005",i,[...s,t.tag],`${m} has ${t.tag} ${x(c)}, which isn't allowed.`,H(String(c),Object.keys(t.variants),`Allowed ${t.tag} values`))}case"object":{if(!n||typeof n!="object"||Array.isArray(n))return r.error("SW1002",i,s,`${m} must be an object, got ${x(n)}.`,"Write it as { ... }.");const c=n;for(const[d,S]of Object.entries(t.fields)){if(c[d]===void 0){S.required&&r.error("SW1001",i,s,`${s.length?m:u} is missing required field '${d}'.`,`Add ${d}: <${C(S.spec)}>.`);continue}R(c[d],S.spec,r,i,[...s,d],u)}for(const d of Object.keys(c)){if(d in t.fields)continue;const S=`${s.length?`'${w}' of `:""}${u}`;if(V[d]&&"tier"in t.fields){r.error("SW1008",i,[...s,d],`'${d}' can't be set on ${S}: ${V[d]}`,`Remove '${d}'. Run 'slop check --prices' to see the computed value.`);continue}const $=fe[d.toLowerCase()],q=$&&$ in t.fields?`Did you mean '${$}'?`:H(d,Object.keys(t.fields),"Known fields");r.error("SW1004",i,[...s,d],`Unknown field '${d}' in ${S}.`,q)}return}}}function U(n,t,r=[]){if(n==null)return[];switch(t.t){case"lazy":return U(n,t.get(),r);case"ref":return[{to:t.to,id:n,path:r}];case"array":return Array.isArray(n)?n.flatMap((i,s)=>U(i,t.of,[...r,s])):[];case"tuple":return Array.isArray(n)?t.of.flatMap((i,s)=>U(n[s],i,[...r,s])):[];case"object":return typeof n=="object"?Object.entries(t.fields).flatMap(([i,s])=>U(n[i],s.spec,[...r,i])):[];case"record":return typeof n=="object"?Object.entries(n).flatMap(([i,s])=>U(s,t.of,[...r,i])):[];case"tagged":{const i=t.variants[String(n[t.tag])];return i?U(n,i,r):[]}default:return[]}}function we(n){const t={};let r=null,i=null,s=null;const u=w=>{r&&s&&((t[r]??={})[w]=s),s=null};for(const w of n.split(`
`)){const m=w.trim(),c=/^(?:export )?(?:interface|type) (\w+)/.exec(w);if(c){r=c[1],s=null;continue}if(i){const $=m.includes("*/");i.push(m.replace(/\*\/.*$/,"").replace(/^\*\s?/,"")),$&&(s=i.join(" ").replace(/\s+/g," ").trim(),i=null);continue}if(m.startsWith("/**")){const $=m.slice(3);$.includes("*/")?s=$.replace(/\*\/.*$/,"").trim():i=[$.trim()];continue}const d=/^ {2}(\w+)\??:/.exec(w);d&&u(d[1]);const S=/^ {2}\| \(?(?:\w+ & )?\{ (?:kind|shape): '(\w+)'/.exec(w);S&&u(S[1]),w.startsWith("}")&&(r=null)}return t}const O=n=>n.t==="lazy"?O(n.get()):n;function ne(n,t){const r=O(n);return r.t==="object"?r:r.t==="tagged"&&typeof t=="string"&&r.variants[t]||null}function xe(n,t,r){const i=O(n);switch(i.t){case"array":return i.of;case"tuple":return i.of[Number(t)];case"record":return i.of;case"numOrPair":return{t:"number",min:i.min,max:i.max};default:return i.t==="tagged"&&t===i.tag?{t:"enum",values:Object.keys(i.variants)}:ne(i,r)?.fields[String(t)]?.spec}}const I=n=>String(+n.toFixed(3));function P(n,t=0){const r=O(n);switch(r.t){case"number":return`${r.int?"whole number":"number"}${r.min!==void 0&&r.max!==void 0?` ${I(r.min)}..${I(r.max)}`:""}`;case"string":return"string";case"ref":return`${Y[r.to]} id`;case"boolean":return"boolean";case"enum":return r.values.map(i=>`'${i}'`).join(" | ");case"array":{const i=r.max!==void 0?` (${r.min?`${r.min}..`:"max "}${r.max})`:"",s=P(r.of,t+1);return`${s.includes(" | ")?`(${s})`:s}[]${i}`}case"tuple":return`[${r.of.map(i=>P(i,t+1)).join(", ")}]`;case"record":return`{ [id]: ${P(r.of,t+1)} }`;case"numOrPair":return`number ${I(r.min)}..${I(r.max)} or [start, end]`;case"paint":return"'#rrggbb' | 'team' | 'team-dark' | 'team-light' | gradient";case"tagged":return r.name??`{ ${r.tag}: ... }`;case"object":return r.name?r.name:t>1?"{ ... }":`{ ${Object.entries(r.fields).map(([i,s])=>`${i}${s.required?"":"?"}: ${P(s.spec,t+1)}`).join("; ")} }`;case"lazy":return P(r.get(),t);default:return r}}function Se(n,t,r){const i=ne(n,r);return i?Object.entries(i.fields).map(([s,u])=>({key:s,spec:u.spec,required:!!u.required,type:P(u.spec),doc:i.name&&t[i.name]?.[s]||void 0})):[]}function $e(n,t,r){const i=O(n);return i.t==="tagged"&&i.name?r[i.name]?.[t]:void 0}function D(n){const t=O(n);switch(t.t){case"number":return t.min!==void 0&&t.max!==void 0?t.min>0?t.min:Math.min(1,t.max):0;case"string":return"new";case"ref":return"";case"boolean":return!0;case"enum":return t.values[0];case"array":return Array.from({length:t.min??0},()=>D(t.of));case"tuple":return t.of.map(D);case"record":return{};case"numOrPair":return t.min;case"paint":return"team";case"tagged":{const[r,i]=Object.entries(t.variants)[0];return{...D(i),[t.tag]:r}}case"object":return Object.fromEntries(Object.entries(t.fields).filter(([,r])=>r.required).map(([r,i])=>[r,D(i.spec)]));case"lazy":return D(t.get());default:return t}}const Ae=[{title:"Unit",spec:de},{title:"Weapon",spec:L},{title:"Ability",spec:Z},{title:"Effect",spec:A},{title:"Status",spec:F},{title:"Aura",spec:_},{title:"Mode",spec:ee},{title:"Sprite",spec:W},{title:"Sounds",spec:K},{title:"Building",spec:ue},{title:"Research",spec:ce},{title:"Race",spec:me}],Re=`// The Slop War content contract. Everything a race, unit or building can be is described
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
// Coordinates are normalized: for a unit, its collision circle is radius 1 and it faces +x (seen from above,
// or from a 3/4 angle with view: 'side');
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
interface SpriteBase {
  parts: readonly Shape[];
  /** Multiplies every coordinate and size (default 1): draw at any size, then fit it. */
  scale?: number;
  anim?: { idle?: readonly Track[]; move?: readonly Track[]; attack?: readonly Track[]; death?: readonly Track[] };
}
/** Seen from above (the default): the engine turns it to the unit's heading. */
export interface TopSprite extends SpriteBase {
  view?: 'top';
}
/** Seen at a 3/4 angle, drawn facing right (+x) with the ground below: the engine mirrors it to face left and
 * never turns it, so it stays upright. */
export interface SideSprite extends SpriteBase {
  view: 'side';
}
export type Sprite = TopSprite | SideSprite;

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
  emblem: Sprite;
  mechanics: RaceMechanics;
  worker: U;
  townhall: B;
  units: Readonly<Record<U, UnitDef<U, B, R>>>;
  buildings: Readonly<Record<B, BuildingDef<U, B, R>>>;
  research: Readonly<Record<R, ResearchDef<U, B>>>;
}
`;export{he as B,Ae as C,ke as I,pe as R,ge as T,de as U,be as a,me as b,ye as c,Y as d,ue as e,ce as f,O as g,$e as h,Se as i,xe as j,P as k,D as l,we as p,U as r,H as s,Re as t,R as v};
