const Ae={1:{supply:[.5,2],sizes:["small","medium"],premium:0,abilities:1,effects:{summon:!1,control:!1,stun:!1,wall:!1},earliest:120},2:{supply:[1,4],sizes:["small","medium","large"],premium:.15,abilities:2,effects:{summon:!0,control:!1,stun:!0,wall:!0},earliest:300},3:{supply:[2,8],sizes:["medium","large","massive"],premium:.3,abilities:3,effects:{summon:!0,control:!0,stun:!0,wall:!0},earliest:540}},de={hp:[1,1500],armor:[0,5],shields:[0,1e3],energyMax:[25,250],speed:[0,6],sight:[2,14],weaponRange:[.1,14],weaponCooldown:[.1,30],weaponDamage:[1,300],weaponHits:[1,8],splashRadius:[.25,3],cargo:[1,16],limit:[1,3],abilityRange:[0,14],abilityEnergy:[0,250],abilityCooldown:[0,300],effectRadius:[.25,6],effectDuration:[.1,60]},Te={townhall:{minerals:400,gas:0,time:71,supply:15},supply:{minerals:100,gas:0,time:21,supply:8},gas:{minerals:75,gas:0,time:21},production:{minerals:150,gas:0,time:46},research:{minerals:125,gas:0,time:25},utility:{minerals:100,gas:50,time:30}},ve={2:{minerals:150,gas:100,time:57},3:{minerals:200,gas:150,time:71}},je={1:{minerals:100,gas:100,time:60},2:{minerals:150,gas:150,time:80},3:{minerals:200,gas:200,time:100}},Oe={small:[200,800],medium:[500,1500],large:[1e3,2500]},F={parts:96,reach:{small:1.6,medium:2,large:2.6,massive:3.4},buildingReach:1.6,tracksPerAnim:8,keysPerTrack:12};function ue(e){const t=r=>Math.max(...r.map(([a,i])=>Math.max(Math.abs(a),Math.abs(i))));switch(e.shape){case"circle":return Math.max(Math.abs(e.x),Math.abs(e.y))+e.r;case"ellipse":return Math.max(Math.abs(e.x),Math.abs(e.y))+Math.max(e.rx,e.ry);case"rect":return Math.max(Math.abs(e.x),Math.abs(e.x+e.w),Math.abs(e.y),Math.abs(e.y+e.h));case"poly":return t(e.points);case"line":return t([e.from,e.to]);case"curve":return t([e.start,...(e.segments??[]).flatMap(r=>r.cp2?[r.cp1,r.to,r.cp2]:[r.cp1,r.to])])}}const J=new WeakMap;function Ue(e){let t=J.get(e);if(t===void 0){const r=e.view==="3/4"?Object.values(e.facings):[e];J.set(e,t=Math.max(0,...r.flatMap(a=>a.parts.map(ue)))*(e.scale??1))}return t}const I={tones:6,duration:2,freq:[20,8e3]};class Ce{list=[];add(t,r,a,i,c,v){const f={code:t,severity:r,message:c,path:i};a&&(f.owner=a),v&&(f.fix=v),this.list.push(f)}error(t,r,a,i,c){this.add(t,"error",r,a,i,c)}warn(t,r,a,i,c){this.add(t,"warning",r,a,i,c)}info(t,r,a,i){this.add(t,"info",r,a,i)}get errors(){return this.list.filter(t=>t.severity==="error").length}}function ce(e,t){let r,a=1/0;for(const i of t){const c=me(e.toLowerCase(),i.toLowerCase());c<a&&(a=c,r=i)}return r!==void 0&&a<=Math.max(2,Math.floor(e.length/3))?r:void 0}function me(e,t){const r=Array.from({length:e.length+1},(a,i)=>[i,...Array(t.length).fill(0)]);for(let a=1;a<=t.length;a++)r[0][a]=a;for(let a=1;a<=e.length;a++)for(let i=1;i<=t.length;i++)r[a][i]=Math.min(r[a-1][i]+1,r[a][i-1]+1,r[a-1][i-1]+(e[a-1]===t[i-1]?0:1));return r[e.length][t.length]}function H(e,t,r){const a=ce(e,t),i=t.length?`${r}: ${t.join(", ")}.`:`There are no ${r}.`;return a?`Did you mean '${a}'? ${i}`:i}const ne={units:"unit",buildings:"building",research:"research"},s=(e,t,r=!1)=>({t:"number",...e!==void 0&&{min:e},...t!==void 0&&{max:t},int:r}),b=e=>s(e[0],e[1]),o={t:"string",nonEmpty:!0},h={t:"boolean"},w=e=>({t:"ref",to:e}),g=(...e)=>({t:"enum",values:e}),y=(e,t,r)=>({t:"array",of:e,...t!==void 0&&{min:t},...r!==void 0&&{max:r}}),l=e=>({t:"object",fields:Object.fromEntries(Object.entries(e).map(([t,r])=>[t,Array.isArray(r)?{spec:r[0],required:!0}:{spec:r}]))}),n=e=>[e,"required"],p=(e,t)=>({...l(t),name:e}),_=["light","armored","bio","mech","massive","psionic"],fe=Object.keys({field:1,sparks:1}),te=Object.keys({bullet:1,shell:1,spit:1,feather:1,bubble:1,spike:1,orb:1,beam:1,pea:1,firepea:1}),m=de,re=l(Object.fromEntries([..._,"structure","summoned"].map(e=>[e,s(0,200)]))),N=p("Status",{speed:s(-.9,1),attackSpeed:s(-.9,1),damage:s(-.9,1),armor:s(-5,5),root:h,stun:h,blind:h,cloak:h,dot:s(0,100),hot:s(0,100),control:h,taunt:h}),L=p("Weapon",{name:n(o),damage:n(b(m.weaponDamage)),hits:s(m.weaponHits[0],m.weaponHits[1],!0),cooldown:n(b(m.weaponCooldown)),range:n(b(m.weaponRange)),minRange:s(.5,8),suicide:h,targets:n(g("ground","air","both")),bonus:re,splash:l({radius:n(b(m.splashRadius)),falloff:g("none","linear"),friendly:h}),line:l({width:n(s(.2,2.5))}),cone:l({arc:n(s(15,180)),friendly:h}),bounce:l({count:n(s(1,5,!0)),range:n(s(1,6)),decay:s(.2,1)}),slow:l({amount:n(s(.05,.75)),duration:n(s(.1,10))}),onHit:l({status:n(N),duration:n(s(.1,15))}),fireWhileMoving:h,projectile:l({speed:n(s(1,40)),look:n(g(...te))})}),B=b(m.effectDuration),$={t:"tagged",tag:"kind",name:"Effect",variants:{damage:l({kind:n(o),amount:n(s(0,500)),bonus:re}),dispel:l({kind:n(o)}),heal:l({kind:n(o),amount:n(s(1,500))}),barrier:l({kind:n(o),amount:n(s(1,500)),duration:n(B)}),energy:l({kind:n(o),amount:n(s(-200,200)),damage:s(.1,3)}),shields:l({kind:n(o),amount:n(s(-500,500))}),status:l({kind:n(o),status:n(N),duration:n(B)}),area:l({kind:n(o),radius:n(b(m.effectRadius)),affects:n(g("enemies","allies","all")),effect:n({t:"lazy",get:()=>$})}),cone:l({kind:n(o),radius:n(s(1,10)),arc:n(s(15,180)),affects:n(g("enemies","allies","all")),effect:n({t:"lazy",get:()=>$})}),line:l({kind:n(o),length:n(s(1,12)),width:n(s(.2,3)),affects:n(g("enemies","allies","all")),effect:n({t:"lazy",get:()=>$})}),zone:l({kind:n(o),radius:n(b(m.effectRadius)),duration:n(s(.5,30)),every:s(.2,5),affects:n(g("enemies","allies","all")),effect:n({t:"lazy",get:()=>$}),look:g(...fe)}),wall:l({kind:n(o),radius:n(s(.5,2.5)),duration:n(s(1,20))}),delay:l({kind:n(o),seconds:n(s(.1,10)),effect:n({t:"lazy",get:()=>$})}),projectile:l({kind:n(o),speed:n(s(1,40)),look:n(g(...te)),effect:n({t:"lazy",get:()=>$})}),channel:l({kind:n(o),duration:n(B),every:n(s(.1,5)),effect:n({t:"lazy",get:()=>$}),leash:s(1,16)}),sequence:l({kind:n(o),effects:n(y({t:"lazy",get:()=>$},1,6))}),summon:l({kind:n(o),unit:n(w("units")),count:n(s(1,8,!0)),duration:B}),pull:l({kind:n(o),distance:n(s(.5,12))}),push:l({kind:n(o),distance:n(s(.5,12))}),blink:l({kind:n(o),distance:n(s(.5,14))}),reveal:l({kind:n(o),radius:n(s(1,14)),duration:n(B)}),mode:l({kind:n(o),to:n(o)})}},ae=l({air:h,ground:h,attributes:y(g(..._),1,4),units:h}),K=p("Aura",{radius:n(s(1,10)),affects:n(g("allies","enemies","all")),status:n(N),only:ae}),ie=p("Ability",{name:n(o),desc:n(o),target:n(g("self","point","unit","ally","enemy")),range:b(m.abilityRange),energy:b(m.abilityEnergy),cooldown:b(m.abilityCooldown),hp:s(1,200),only:ae,effect:n($),research:w("research"),autocast:h}),R=s(-16,16),T={t:"tuple",of:[R,R]},U={part:o,fill:{t:"paint"},stroke:{t:"paint"},width:s(.01,5)},ge=(e,t)=>Object.fromEntries(Object.entries(t).map(([r,a])=>[r,{...a,name:e}])),he=p("CurveSegment",{cp1:n(T),cp2:T,to:n(T)}),be={t:"tagged",tag:"shape",name:"Shape",variants:ge("PartBase",{circle:l({shape:n(o),...U,x:n(R),y:n(R),r:n(s(.01,16))}),ellipse:l({shape:n(o),...U,x:n(R),y:n(R),rx:n(s(.01,16)),ry:n(s(.01,16)),rotate:s(-360,360)}),rect:l({shape:n(o),...U,x:n(R),y:n(R),w:n(s(.01,32)),h:n(s(.01,32)),round:s(0,1),rotate:s(-360,360)}),poly:l({shape:n(o),...U,points:n(y(T,3,24))}),line:l({shape:n(o),...U,from:n(T),to:n(T)}),curve:l({shape:n(o),...U,start:n(T),segments:n(y(he,1,16)),closed:h})})},pe=p("Track",{part:n(o),period:n(s(.1,10)),keys:n(y(p("Keyframe",{t:n(s(0,1)),dx:s(-.5,.5),dy:s(-.5,.5),rotate:s(-360,360),scale:s(.05,2.5),alpha:s(0,1)}),2,F.keysPerTrack))}),W=y(pe,0,F.tracksPerAnim),V={parts:n(y(be,1,F.parts)),anim:p("Clips",{idle:W,move:W,attack:W,death:W})},G=s(.1,F.reach.massive),se=p("Drawing",V),Q=p("Picture",{...V,scale:G}),ye=Object.keys({s:1,se:1,e:1,ne:1,n:1}),Y={t:"tagged",tag:"view",name:"Sprite",default:"top",variants:{top:p("TopSprite",{view:o,...V,scale:G}),"3/4":p("ThreeQuarterSprite",{view:n(o),facings:n(l(Object.fromEntries(ye.map(e=>[e,n(se)])))),scale:G})}},oe=p("Mode",{name:n(o),switchTime:n(s(0,10)),speed:b(m.speed),armor:b(m.armor),weapons:y(L,0,3),air:h,hidden:h,art:Y}),we=p("Tone",{wave:n(g("sine","square","saw","triangle","noise")),freq:{t:"numOrPair",min:I.freq[0],max:I.freq[1]},duration:n(s(.01,I.duration)),delay:s(0,1.5),attack:s(0,1),gain:s(0,1),filter:l({type:n(g("lowpass","highpass","bandpass")),freq:n(s(20,12e3))})}),q=y(we,1,I.tones),Z=p("Sounds",{attack:q,death:q,ready:q,ability:{t:"record",of:q}}),ke=p("UnitDef",{name:n(o),desc:n(o),tier:n(s(1,3,!0)),from:w("buildings"),morphFrom:w("units"),mergeFrom:y(w("units"),2,4),requires:y(w("buildings")),supply:n(s(0,8)),hp:n(b(m.hp)),armor:n(b(m.armor)),shields:b(m.shields),energy:l({max:n(b(m.energyMax)),start:n(s(0,250))}),speed:n(b(m.speed)),sight:n(b(m.sight)),size:n(g("small","medium","large","massive")),air:h,attributes:n(y(g(..._),0,4)),weapons:y(L,0,3),abilities:{t:"record",of:ie},modes:{t:"record",of:oe},onDeath:$,invulnerable:h,aura:K,cargo:s(m.cargo[0],m.cargo[1],!0),detector:h,cloaked:h,worker:h,hangar:l({unit:n(w("units")),max:n(s(1,8,!0)),build:n(s(1,60)),range:n(s(3,12))}),gas:g("none","low","normal","high","only"),limit:s(m.limit[0],m.limit[1],!0),art:n(Y),sound:Z}),xe=p("BuildingDef",{name:n(o),desc:n(o),role:n(g("townhall","supply","gas","production","tech","research","defense","utility")),footprint:n(g("small","medium","large")),techLevel:s(2,3,!0),upgradeOf:w("buildings"),requires:y(w("buildings")),trains:y(w("units")),hp:n(s(1,3e3)),armor:n(b(m.armor)),shields:b(m.shields),weapons:y(L,0,2),aura:K,detector:h,cargo:s(1,8,!0),field:s(2,10),spread:s(2,14),gas:g("none","low","normal","high","only"),art:n(Q),sound:Z}),$e=p("ResearchDef",{name:n(o),desc:n(o),at:n(w("buildings")),tier:n(s(1,3,!0)),requires:y(w("buildings")),unit:n(w("units")),stats:l({hp:s(1,300),armor:s(1,3),shields:s(1,200),speed:s(.1,2),sight:s(1,4),range:s(.5,3)}),unlocks:o}),Se=p("RaceDef",{id:n(o),name:n(o),desc:n(o),theme:n(o),emblem:n(Q),mechanics:n(p("RaceMechanics",{build:n(g("construct","summon","morph")),production:n(g("queue","eggs")),placement:n(g("anywhere","field","ground")),sustain:n(g("repair","shields","regenerate"))})),worker:n(w("units")),townhall:n(w("buildings")),units:n({t:"record",of:{t:"lazy",get:()=>({t:"boolean"})}}),buildings:n({t:"record",of:{t:"lazy",get:()=>({t:"boolean"})}}),research:n({t:"record",of:{t:"lazy",get:()=>({t:"boolean"})}})}),Re={hitpoints:"hp",health:"hp",life:"hp",maxhp:"hp",hit_points:"hp",shield:"shields",mana:"energy",movespeed:"speed",movementspeed:"speed",move_speed:"speed",vision:"sight",sightrange:"sight",los:"sight",defense:"armor",armour:"armor",food:"supply",pop:"supply",population:"supply",weapon:"weapons",attack:"weapons",attacks:"weapons",skills:"abilities",spells:"abilities",ability:"abilities",spell:"abilities",description:"desc",producedby:"from",trainedat:"from",builtfrom:"from",requirements:"requires",prerequisites:"requires",sprite:"art",graphics:"art",sounds:"sound",sfx:"sound",dmg:"damage",attackrange:"range",cd:"cooldown",attackspeed:"cooldown",target:"targets",aoe:"splash",radius:"r",color:"fill",colour:"fill"},ee={cost:"costs are computed from the unit's stats, weapons, abilities and tier (that is how balance works).",minerals:"the mineral cost is computed from the unit's strength.",gas:'is the gas share ("none" | "low" | "normal" | "high"), not an amount.',price:"prices are computed from the unit's strength.",buildtime:"build time is computed from the unit's price.",buildTime:"build time is computed from the unit's price.",time:"build time is computed from the unit's price."},x=e=>typeof e=="string"?`'${e}'`:Array.isArray(e)?"an array":e===null?"null":typeof e=="object"?"an object":`${typeof e} ${String(e)}`,E=e=>{switch(e.t){case"number":return"a number";case"string":return"a string";case"ref":return`the id of a ${ne[e.to]}`;case"boolean":return"true or false";case"enum":return`one of ${e.values.map(t=>`'${t}'`).join(", ")}`;case"array":case"tuple":return"an array";case"numOrPair":return"a number or [start, end]";case"paint":return"a colour like '#a0522d' or 'team' / 'team-dark' / 'team-light'";case"lazy":return E(e.get());case"object":case"record":case"tagged":return"an object";default:return e}};function X(e,t){const r=(t&&typeof t=="object"?t[e.tag]:void 0)??e.default;return typeof r=="string"&&Object.hasOwn(e.variants,r)?e.variants[r]:void 0}function S(e,t,r,a,i,c){const v=i.length?i.map(u=>typeof u=="number"?`[${u}]`:u).join(".").replace(/\.\[/g,"["):c,f=`'${v}' in ${c}`;switch(t.t){case"lazy":return S(e,t.get(),r,a,i,c);case"number":{if(typeof e!="number"||!Number.isFinite(e))return r.error("SW1002",a,i,`${f} must be a number, got ${x(e)}.`,typeof e=="string"&&e.trim()!==""&&!Number.isNaN(Number(e))?`Write ${Number(e)} without quotes.`:`Use a number${t.min!==void 0?` between ${t.min} and ${t.max}`:""}.`);if(t.int&&!Number.isInteger(e))return r.error("SW1003",a,i,`${f} must be a whole number, got ${e}.`,`Use ${Math.round(e)}.`);if(t.min!==void 0&&e<t.min||t.max!==void 0&&e>t.max){const u=e<(t.min??-1/0)?t.min:t.max;return r.error("SW1003",a,i,`${f} is ${e}; allowed range is ${t.min} to ${t.max}.`,`Use ${u} (the ${e<u?"minimum":"maximum"}) or a value in range.`)}return}case"string":case"ref":return typeof e!="string"?r.error("SW1002",a,i,`${f} must be a string, got ${x(e)}.`,"Write it in quotes."):(t.t==="ref"||t.nonEmpty)&&!e.trim()?r.error("SW1006",a,i,`${f} must not be empty.`,`Write a short ${i.at(-1)==="desc"?"description":"value"}.`):void 0;case"boolean":return typeof e!="boolean"?r.error("SW1002",a,i,`${f} must be true or false, got ${x(e)}.`):void 0;case"enum":return typeof e!="string"||!t.values.includes(e)?r.error("SW1005",a,i,`${f} is ${x(e)}, which isn't allowed.`,typeof e=="string"?H(e,[...t.values],"Allowed values"):`Use ${E(t)}.`):void 0;case"paint":{const u=d=>typeof d=="string"&&(/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(d)||["team","team-dark","team-light"].includes(d));if(u(e))return;if(e&&typeof e=="object"&&!Array.isArray(e)){const d=e,k=()=>{if(!Array.isArray(d.stops)||d.stops.length!==2){r.error("SW1002",a,[...i,"stops"],`'stops' in ${c} must be [startColour, endColour].`);return}d.stops.forEach((A,j)=>{u(A)||r.error("SW4003",a,[...i,"stops",j],`Gradient stop ${j} in ${c} is ${x(A)}, not a colour.`,`Use ${E(t)}.`)})};if(d.kind==="linear"){S(e,l({kind:n(o),from:n(T),to:n(T),stops:n(y(o,2,2))}),r,a,i,c),k();return}if(d.kind==="radial"){S(e,l({kind:n(o),x:n(R),y:n(R),r:n(s(.01,16)),stops:n(y(o,2,2))}),r,a,i,c),k();return}}return r.error("SW4003",a,i,`${f} is ${x(e)}, not a colour or gradient.`,`Use ${E(t)}, or linearGradient / radialGradient.`)}case"numOrPair":if(typeof e=="number")return S(e,s(t.min,t.max),r,a,i,c);if(Array.isArray(e)&&e.length===2){e.forEach((u,d)=>S(u,s(t.min,t.max),r,a,[...i,d],c));return}return r.error("SW1002",a,i,`${f} must be ${E(t)}, got ${x(e)}.`);case"tuple":if(!Array.isArray(e)||e.length!==t.of.length)return r.error("SW1002",a,i,`${f} must be an array of ${t.of.length} values, got ${x(e)}.`,"Write it as [x, y].");t.of.forEach((u,d)=>S(e[d],u,r,a,[...i,d],c));return;case"array":if(!Array.isArray(e))return r.error("SW1002",a,i,`${f} must be an array, got ${x(e)}.`,"Wrap it in [ ].");if(t.min!==void 0&&e.length<t.min)return r.error("SW1007",a,i,`${f} needs at least ${t.min} item${t.min===1?"":"s"}, has ${e.length}.`);if(t.max!==void 0&&e.length>t.max)return r.error("SW1007",a,i,`${f} has ${e.length} items; the maximum is ${t.max}.`,`Remove ${e.length-t.max}.`);e.forEach((u,d)=>S(u,t.of,r,a,[...i,d],c));return;case"record":if(!e||typeof e!="object"||Array.isArray(e))return r.error("SW1002",a,i,`${f} must be an object, got ${x(e)}.`);for(const[u,d]of Object.entries(e))t.of.t==="lazy"&&t.of.get().t==="boolean"||S(d,t.of,r,a,[...i,u],c);return;case"tagged":{if(!e||typeof e!="object")return r.error("SW1002",a,i,`${f} must be an object with '${t.tag}', got ${x(e)}.`);const u=e[t.tag],d=X(t,e);return d?S(e,d,r,a,i,c):r.error("SW1005",a,[...i,t.tag],`${f} has ${t.tag} ${x(u)}, which isn't allowed.`,H(String(u),Object.keys(t.variants),`Allowed ${t.tag} values`))}case"object":{if(!e||typeof e!="object"||Array.isArray(e))return r.error("SW1002",a,i,`${f} must be an object, got ${x(e)}.`,"Write it as { ... }.");const u=e;for(const[d,k]of Object.entries(t.fields)){if(u[d]===void 0){k.required&&r.error("SW1001",a,i,`${i.length?f:c} is missing required field '${d}'.`,`Add ${d}: <${E(k.spec)}>.`);continue}S(u[d],k.spec,r,a,[...i,d],c)}for(const d of Object.keys(u)){if(d in t.fields)continue;const k=`${i.length?`'${v}' of `:""}${c}`;if(ee[d]&&"tier"in t.fields){r.error("SW1008",a,[...i,d],`'${d}' can't be set on ${k}: ${ee[d]}`,`Remove '${d}'. Run 'slop check --prices' to see the computed value.`);continue}const A=Re[d.toLowerCase()],j=A&&A in t.fields?`Did you mean '${A}'?`:H(d,Object.keys(t.fields),"Known fields");r.error("SW1004",a,[...i,d],`Unknown field '${d}' in ${k}.`,j)}return}}}function C(e,t,r=[]){if(e==null)return[];switch(t.t){case"lazy":return C(e,t.get(),r);case"ref":return[{to:t.to,id:e,path:r}];case"array":return Array.isArray(e)?e.flatMap((a,i)=>C(a,t.of,[...r,i])):[];case"tuple":return Array.isArray(e)?t.of.flatMap((a,i)=>C(e[i],a,[...r,i])):[];case"object":return typeof e=="object"?Object.entries(t.fields).flatMap(([a,i])=>C(e[a],i.spec,[...r,a])):[];case"record":return typeof e=="object"?Object.entries(e).flatMap(([a,i])=>C(i,t.of,[...r,a])):[];case"tagged":{const a=X(t,e);return a?C(e,a,r):[]}default:return[]}}function Ee(e){const t={},r={};let a=null,i=null,c=null;const v=u=>{a&&c&&((t[a]??={})[u]=c),c=null};for(const u of e.split(`
`)){const d=u.trim(),k=/^(?:export )?(?:interface|type) (\w+)(?:<.*?>)?(?: extends ([\w, ]+))?/.exec(u);if(k){a=k[1],k[2]&&(r[a]=k[2].split(",").map(O=>O.trim())),c=null;continue}if(i){const O=d.includes("*/");i.push(d.replace(/\*\/.*$/,"").replace(/^\*\s?/,"")),O&&(c=i.join(" ").replace(/\s+/g," ").trim(),i=null);continue}if(d.startsWith("/**")){const O=d.slice(3);O.includes("*/")?c=O.replace(/\*\/.*$/,"").trim():i=[O.trim()];continue}const A=/^ {2}(\w+)\??:/.exec(u);A&&v(A[1]);const j=/^ {2}\| \(?(?:\w+ & )?\{ (?:kind|shape): '(\w+)'/.exec(u);j&&v(j[1]),u.startsWith("}")&&(a=null)}const f=u=>t[u]=Object.assign({},...(r[u]??[]).map(f),t[u]);for(const u of Object.keys(r))f(u);return t}const P=e=>e.t==="lazy"?P(e.get()):e;function le(e,t){const r=P(e);return r.t==="object"?r:r.t==="tagged"?X(r,{[r.tag]:t})??null:null}function Me(e,t,r){const a=P(e);switch(a.t){case"array":return a.of;case"tuple":return a.of[Number(t)];case"record":return a.of;case"numOrPair":return{t:"number",min:a.min,max:a.max};default:return a.t==="tagged"&&t===a.tag?{t:"enum",values:Object.keys(a.variants)}:le(a,r)?.fields[String(t)]?.spec}}const z=e=>String(+e.toFixed(3));function M(e,t=0){const r=P(e);switch(r.t){case"number":return`${r.int?"whole number":"number"}${r.min!==void 0&&r.max!==void 0?` ${z(r.min)}..${z(r.max)}`:""}`;case"string":return"string";case"ref":return`${ne[r.to]} id`;case"boolean":return"boolean";case"enum":return r.values.map(a=>`'${a}'`).join(" | ");case"array":{const a=r.max!==void 0?` (${r.min?`${r.min}..`:"max "}${r.max})`:"",i=M(r.of,t+1);return`${i.includes(" | ")?`(${i})`:i}[]${a}`}case"tuple":return`[${r.of.map(a=>M(a,t+1)).join(", ")}]`;case"record":return`{ [id]: ${M(r.of,t+1)} }`;case"numOrPair":return`number ${z(r.min)}..${z(r.max)} or [start, end]`;case"paint":return"'#rrggbb' | 'team' | 'team-dark' | 'team-light' | gradient";case"tagged":return r.name??`{ ${r.tag}: ... }`;case"object":return r.name?r.name:t>1?"{ ... }":`{ ${Object.entries(r.fields).map(([a,i])=>`${a}${i.required?"":"?"}: ${M(i.spec,t+1)}`).join("; ")} }`;case"lazy":return M(r.get(),t);default:return r}}function Pe(e,t,r){const a=le(e,r);return a?Object.entries(a.fields).map(([i,c])=>({key:i,spec:c.spec,required:!!c.required,type:M(c.spec),doc:a.name&&t[a.name]?.[i]||void 0})):[]}function Be(e,t,r){const a=P(e);if(a.t!=="tagged")return;const i=a.variants[t]?.name;return a.name&&r[a.name]?.[t]||i&&r[i]?.[a.tag]||void 0}function D(e){const t=P(e);switch(t.t){case"number":return t.min!==void 0&&t.max!==void 0?t.min>0?t.min:Math.min(1,t.max):0;case"string":return"new";case"ref":return"";case"boolean":return!0;case"enum":return t.values[0];case"array":return Array.from({length:t.min??0},()=>D(t.of));case"tuple":return t.of.map(D);case"record":return{};case"numOrPair":return t.min;case"paint":return"team";case"tagged":{const[r,a]=Object.entries(t.variants)[0];return{...D(a),[t.tag]:r}}case"object":return Object.fromEntries(Object.entries(t.fields).filter(([,r])=>r.required).map(([r,a])=>[r,D(a.spec)]));case"lazy":return D(t.get());default:return t}}const De=[{title:"Unit",spec:ke},{title:"Weapon",spec:L},{title:"Ability",spec:ie},{title:"Effect",spec:$},{title:"Status",spec:N},{title:"Aura",spec:K},{title:"Mode",spec:oe},{title:"Sprite",spec:Y},{title:"Drawing",spec:se},{title:"Picture",spec:Q},{title:"Sounds",spec:Z},{title:"Building",spec:xe},{title:"Research",spec:$e},{title:"Race",spec:Se}],We=`// The Slop War content contract. Everything a race, unit or building can be is described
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
/** What bonus damage can key on: a unit attribute, any building, or any unit an ability or hangar summoned. */
export type BonusTag = Attribute | 'structure' | 'summoned';
export type Bonus = Partial<Record<BonusTag, number>>;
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
  /** Extra damage per hit against an attribute, buildings or summoned units. */
  bonus?: Bonus;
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
/** How a zone looks: a glowing field on the ground, or balls of lightning circling its centre (best on a zone that follows a unit). */
export type ZoneLook = 'field' | 'sparks';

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
  | { kind: 'damage'; amount: number; bonus?: Bonus }
  | { kind: 'heal'; amount: number }
  /** Removes the statuses and barrier the target's own side gave it (on an enemy), or that enemies put on it (on an ally). */
  | { kind: 'dispel' }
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
  | { kind: 'zone'; radius: number; duration: number; every?: number; affects: 'enemies' | 'allies' | 'all'; effect: Effect<U>; look?: ZoneLook }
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
// Coordinates are normalized: for a unit, its collision circle is radius 1 and it faces +x (seen from above),
// or toward each of its 5 facings (view: '3/4');
// for a building, its footprint spans -1..1 in x and y and the art must stay inside it. A unit must stay within
// ART_LIMITS.reach for its size (after \`scale\`). y points down, like SVG/canvas.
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
export interface Clips {
  idle?: readonly Track[];
  move?: readonly Track[];
  attack?: readonly Track[];
  death?: readonly Track[];
}
/** Shapes and how they move. */
export interface Drawing {
  parts: readonly Shape[];
  /** Tracks per clip: idle, move, attack, and death (played once). */
  anim?: Clips;
}
interface Fit {
  /** Multiplies every coordinate and size (default 1): draw at any size, then fit it. */
  scale?: number;
}
/** Art that keeps one pose: a building or an emblem. */
export interface Picture extends Drawing, Fit {}
export interface TopSprite extends Picture {
  /** Quick look: 1 drawing seen from above, facing +x, which the game rotates to any heading. */
  view?: 'top';
}
/** Where a 3/4 drawing faces: s is toward the camera, n away from it. */
export type Facing = 's' | 'se' | 'e' | 'ne' | 'n';
/** One drawing per facing, each with the ground below and light from the top left. */
export type Facings = Readonly<Record<Facing, Drawing>>;
export interface ThreeQuarterSprite extends Fit {
  /** High-quality look: the classic RTS 3/4 view: 5 drawings (front, back, side and diagonals), mirrored to 8 facings. */
  view: '3/4';
  /** Mirrored to face sw, w and nw. Use the same part names in each so they move alike. */
  facings: Facings;
}
export type Sprite = TopSprite | ThreeQuarterSprite;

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
  art: Picture;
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
  emblem: Picture;
  mechanics: RaceMechanics;
  worker: U;
  townhall: B;
  units: Readonly<Record<U, UnitDef<U, B, R>>>;
  buildings: Readonly<Record<B, BuildingDef<U, B, R>>>;
  research: Readonly<Record<R, ResearchDef<U, B>>>;
}
`;export{F as A,Te as B,De as C,ye as F,Ce as I,je as R,Ae as T,ke as U,ve as a,Se as b,Oe as c,ne as d,ue as e,xe as f,$e as g,Ue as h,P as i,Be as j,Pe as k,Me as l,M as m,D as n,Ee as p,C as r,H as s,We as t,S as v};
