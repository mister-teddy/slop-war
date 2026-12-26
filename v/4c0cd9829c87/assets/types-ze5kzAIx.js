const me={1:{supply:[.5,2],sizes:["small","medium"],premium:0,abilities:1,effects:{summon:!1,control:!1,stun:!1,wall:!1},earliest:120},2:{supply:[1,4],sizes:["small","medium","large"],premium:.15,abilities:2,effects:{summon:!0,control:!1,stun:!0,wall:!0},earliest:300},3:{supply:[2,8],sizes:["medium","large","massive"],premium:.3,abilities:3,effects:{summon:!0,control:!0,stun:!0,wall:!0},earliest:540}},he={limits:{supply:[3,6],sizes:["small","medium","large"],abilities:4,effects:me[1].effects},xp:[0,200,600,1300,2400,4e3],sharers:2,growth:.1,regen:.005,reach:10,creepCap:4,revive:.6,pricedAt:[1,3],trainTime:55},Me=(e=1)=>e>=5?3:e>=3?2:1,Ue=e=>1+he.growth*Math.max(0,e-1),Ce=1.25,fe={hp:[1,1500],armor:[0,5],shields:[0,1e3],energyMax:[25,250],speed:[0,6],sight:[2,14],weaponRange:[.1,14],weaponCooldown:[.1,30],weaponDamage:[1,300],weaponHits:[1,8],splashRadius:[.25,3],cargo:[1,16],limit:[1,3],abilityRange:[0,14],abilityEnergy:[0,250],abilityCooldown:[0,300],effectRadius:[.25,6],effectDuration:[.1,60]},Pe={townhall:{minerals:400,gas:0,time:71,supply:15},supply:{minerals:100,gas:0,time:21,supply:8},gas:{minerals:75,gas:0,time:21},production:{minerals:150,gas:0,time:46},research:{minerals:125,gas:0,time:25},utility:{minerals:100,gas:50,time:30}},De={2:{minerals:150,gas:100,time:57},3:{minerals:200,gas:150,time:71}},We={1:{minerals:100,gas:100,time:60},2:{minerals:150,gas:150,time:80},3:{minerals:200,gas:200,time:100}},Be={small:[200,800],medium:[500,1500],large:[1e3,2500]},L={parts:96,reach:{small:1.6,medium:2,large:2.6,massive:3.4},buildingReach:1.6,tracksPerAnim:8,keysPerTrack:12};function ge(e){const t=r=>Math.max(...r.map(([a,s])=>Math.max(Math.abs(a),Math.abs(s))));switch(e.shape){case"circle":return Math.max(Math.abs(e.x),Math.abs(e.y))+e.r;case"ellipse":{const r=(e.rotate??0)*Math.PI/180,[a,s]=[Math.cos(r),Math.sin(r)];return Math.max(Math.abs(e.x)+Math.hypot(e.rx*a,e.ry*s),Math.abs(e.y)+Math.hypot(e.rx*s,e.ry*a))}case"rect":return Math.max(Math.abs(e.x),Math.abs(e.x+e.w),Math.abs(e.y),Math.abs(e.y+e.h));case"poly":return t(e.points);case"line":return t([e.from,e.to]);case"curve":return t([e.start,...(e.segments??[]).flatMap(r=>r.cp2?[r.cp1,r.to,r.cp2]:[r.cp1,r.to])])}}const ee=new WeakMap;function Fe(e){let t=ee.get(e);if(t===void 0){const r=e.view==="3/4"?Object.values(e.facings):[e];ee.set(e,t=Math.max(0,...r.flatMap(a=>a.parts.map(ge)))*(e.scale??1))}return t}const H={tones:6,duration:2,freq:[20,8e3]};class qe{list=[];add(t,r,a,s,d,T){const h={code:t,severity:r,message:d,path:s};a&&(h.owner=a),T&&(h.fix=T),this.list.push(h)}error(t,r,a,s,d){this.add(t,"error",r,a,s,d)}warn(t,r,a,s,d){this.add(t,"warning",r,a,s,d)}info(t,r,a,s){this.add(t,"info",r,a,s)}get errors(){return this.list.filter(t=>t.severity==="error").length}}function pe(e,t){let r,a=1/0;for(const s of t){const d=be(e.toLowerCase(),s.toLowerCase());d<a&&(a=d,r=s)}return r!==void 0&&a<=Math.max(2,Math.floor(e.length/3))?r:void 0}function be(e,t){const r=Array.from({length:e.length+1},(a,s)=>[s,...Array(t.length).fill(0)]);for(let a=1;a<=t.length;a++)r[0][a]=a;for(let a=1;a<=e.length;a++)for(let s=1;s<=t.length;s++)r[a][s]=Math.min(r[a-1][s]+1,r[a][s-1]+1,r[a-1][s-1]+(e[a-1]===t[s-1]?0:1));return r[e.length][t.length]}function G(e,t,r){const a=pe(e,t),s=t.length?`${r}: ${t.join(", ")}.`:`There are no ${r}.`;return a?`Did you mean '${a}'? ${s}`:s}const te={units:"unit",buildings:"building",research:"research"},i=(e,t,r=!1)=>({t:"number",...e!==void 0&&{min:e},...t!==void 0&&{max:t},int:r}),b=e=>i(e[0],e[1]),o={t:"string",nonEmpty:!0},g={t:"boolean"},w=e=>({t:"ref",to:e}),m=(...e)=>({t:"enum",values:e}),y=(e,t,r)=>({t:"array",of:e,...t!==void 0&&{min:t},...r!==void 0&&{max:r}}),l=e=>({t:"object",fields:Object.fromEntries(Object.entries(e).map(([t,r])=>[t,Array.isArray(r)?{spec:r[0],required:!0}:{spec:r}]))}),n=e=>[e,"required"],p=(e,t)=>({...l(t),name:e}),V=["light","armored","bio","mech","massive","psionic"],ye=Object.keys({field:1,sparks:1}),re=Object.keys({bullet:1,shell:1,spit:1,feather:1,bubble:1,spike:1,orb:1,beam:1,pea:1,firepea:1,axe:1,stone:1,icicle:1,leaf:1,firepot:1,spirit:1}),we=Object.keys({sparks:1,splinters:1,goo:1,petals:1,leaves:1,feathers:1,stars:1,snow:1,embers:1,bones:1,dust:1,wax:1,mist:1,lightning:1,pixels:1}),ae=m(...Object.values({1:1,3:3,5:5})),f=fe,ie=l(Object.fromEntries([...V,"structure","summoned"].map(e=>[e,i(0,200)]))),F=p("Status",{speed:i(-.9,1),attackSpeed:i(-.9,1),damage:i(-.9,1),armor:i(-5,5),root:g,stun:g,blind:g,cloak:g,dot:i(0,100),hot:i(0,100),control:g,taunt:g,leech:i(0,1),energy:i(0,10)}),O=p("Fx",{matter:n(m(...we)),color:n({t:"color"}),glow:{t:"color"}}),N=p("Weapon",{name:n(o),damage:n(b(f.weaponDamage)),hits:i(f.weaponHits[0],f.weaponHits[1],!0),cooldown:n(b(f.weaponCooldown)),range:n(b(f.weaponRange)),minRange:i(.5,8),suicide:g,targets:n(m("ground","air","both")),bonus:ie,splash:l({radius:n(b(f.splashRadius)),falloff:m("none","linear"),friendly:g}),line:l({width:n(i(.2,2.5))}),cone:l({arc:n(i(15,180)),friendly:g}),bounce:l({count:n(i(1,5,!0)),range:n(i(1,6)),decay:i(.2,1)}),slow:l({amount:n(i(.05,.75)),duration:n(i(.1,10))}),onHit:l({status:n(F),duration:n(i(.1,15))}),fireWhileMoving:g,loot:i(1,20,!0),projectile:l({speed:n(i(1,40)),look:n(m(...re))}),fx:O}),W=b(f.effectDuration),S={t:"tagged",tag:"kind",name:"Effect",variants:{damage:l({kind:n(o),amount:n(i(0,500)),bonus:ie}),dispel:l({kind:n(o)}),heal:l({kind:n(o),amount:n(i(1,500))}),barrier:l({kind:n(o),amount:n(i(1,500)),duration:n(W)}),energy:l({kind:n(o),amount:n(i(-200,200)),damage:i(.1,3)}),shields:l({kind:n(o),amount:n(i(-500,500))}),status:l({kind:n(o),status:n(F),duration:n(W)}),area:l({kind:n(o),radius:n(b(f.effectRadius)),affects:n(m("enemies","allies","all")),effect:n({t:"lazy",get:()=>S})}),cone:l({kind:n(o),radius:n(i(1,10)),arc:n(i(15,180)),affects:n(m("enemies","allies","all")),effect:n({t:"lazy",get:()=>S})}),line:l({kind:n(o),length:n(i(1,12)),width:n(i(.2,3)),affects:n(m("enemies","allies","all")),effect:n({t:"lazy",get:()=>S})}),zone:l({kind:n(o),radius:n(b(f.effectRadius)),duration:n(i(.5,30)),every:i(.2,5),affects:n(m("enemies","allies","all")),effect:n({t:"lazy",get:()=>S}),look:m(...ye)}),wall:l({kind:n(o),radius:n(i(.5,2.5)),duration:n(i(1,20))}),delay:l({kind:n(o),seconds:n(i(.1,10)),effect:n({t:"lazy",get:()=>S})}),projectile:l({kind:n(o),speed:n(i(1,40)),look:n(m(...re)),effect:n({t:"lazy",get:()=>S})}),channel:l({kind:n(o),duration:n(W),every:n(i(.1,5)),effect:n({t:"lazy",get:()=>S}),leash:i(1,16)}),sequence:l({kind:n(o),effects:n(y({t:"lazy",get:()=>S},1,6))}),summon:l({kind:n(o),unit:n(w("units")),count:n(i(1,8,!0)),duration:W,uses:m("corpses")}),pull:l({kind:n(o),distance:n(i(.5,12))}),push:l({kind:n(o),distance:n(i(.5,12))}),blink:l({kind:n(o),distance:n(i(.5,14))}),reveal:l({kind:n(o),radius:n(i(1,14)),duration:n(W)}),mode:l({kind:n(o),to:n(o)})}},se=l({air:g,ground:g,attributes:y(m(...V),1,4),units:g}),K=p("Aura",{radius:n(i(1,10)),affects:n(m("allies","enemies","all")),status:n(F),only:se,level:ae,fx:O}),oe=p("Ability",{name:n(o),desc:n(o),target:n(m("self","point","unit","ally","enemy")),range:b(f.abilityRange),energy:b(f.abilityEnergy),cooldown:b(f.abilityCooldown),hp:i(1,200),only:se,effect:n(S),research:w("research"),level:ae,autocast:g,fx:O}),v=i(-16,16),A={t:"tuple",of:[v,v]},U={part:o,fill:{t:"paint"},stroke:{t:"paint"},width:i(.01,5)},ke=(e,t)=>Object.fromEntries(Object.entries(t).map(([r,a])=>[r,{...a,name:e}])),xe=p("CurveSegment",{cp1:n(A),cp2:A,to:n(A)}),Se={t:"tagged",tag:"shape",name:"Shape",variants:ke("PartBase",{circle:l({shape:n(o),...U,x:n(v),y:n(v),r:n(i(.01,16))}),ellipse:l({shape:n(o),...U,x:n(v),y:n(v),rx:n(i(.01,16)),ry:n(i(.01,16)),rotate:i(-360,360)}),rect:l({shape:n(o),...U,x:n(v),y:n(v),w:n(i(.01,32)),h:n(i(.01,32)),round:i(0,1),rotate:i(-360,360)}),poly:l({shape:n(o),...U,points:n(y(A,3,24))}),line:l({shape:n(o),...U,from:n(A),to:n(A)}),curve:l({shape:n(o),...U,start:n(A),segments:n(y(xe,1,16)),closed:g})})},$e=p("Track",{part:n(o),period:n(i(.1,10)),keys:n(y(p("Keyframe",{t:n(i(0,1)),dx:i(-.5,.5),dy:i(-.5,.5),rotate:i(-360,360),scale:i(.05,2.5),stretch:i(.4,2.5),alpha:i(0,1)}),2,L.keysPerTrack))}),q=y($e,0,L.tracksPerAnim),Q={parts:n(y(Se,1,L.parts)),anim:p("Clips",{idle:q,move:q,attack:q,death:q})},_=i(.1,L.reach.massive),le=p("Drawing",Q),Y=p("Picture",{...Q,scale:_}),ve=Object.keys({s:1,se:1,e:1,ne:1,n:1}),Z={t:"tagged",tag:"view",name:"Sprite",default:"top",variants:{top:p("TopSprite",{view:o,...Q,scale:_}),"3/4":p("ThreeQuarterSprite",{view:n(o),facings:n(l(Object.fromEntries(ve.map(e=>[e,n(le)])))),scale:_})}},ce=p("Mode",{name:n(o),switchTime:n(i(0,10)),speed:b(f.speed),armor:b(f.armor),weapons:y(N,0,3),air:g,hidden:g,art:Z}),Re=p("Tone",{wave:n(m("sine","square","saw","triangle","noise")),freq:{t:"numOrPair",min:H.freq[0],max:H.freq[1]},duration:n(i(.01,H.duration)),delay:i(0,1.5),attack:i(0,1),gain:i(0,1),filter:l({type:n(m("lowpass","highpass","bandpass")),freq:n(i(20,12e3))})}),z=y(Re,1,H.tones),X=p("Sounds",{attack:z,death:z,ready:z,ability:{t:"record",of:z}}),Ae=p("UnitDef",{name:n(o),desc:n(o),tier:n(i(1,3,!0)),from:w("buildings"),morphFrom:w("units"),mergeFrom:y(w("units"),2,4),requires:y(w("buildings")),supply:n(i(0,8)),hp:n(b(f.hp)),armor:n(b(f.armor)),shields:b(f.shields),energy:l({max:n(b(f.energyMax)),start:n(i(0,250))}),speed:n(b(f.speed)),sight:n(b(f.sight)),size:n(m("small","medium","large","massive")),air:g,attributes:n(y(m(...V),0,4)),weapons:y(N,0,3),abilities:{t:"record",of:oe},modes:{t:"record",of:ce},onDeath:S,invulnerable:g,aura:K,hero:g,night:F,openBack:i(.25,1),cargo:i(f.cargo[0],f.cargo[1],!0),detector:g,cloaked:g,worker:g,hangar:l({unit:n(w("units")),max:n(i(1,8,!0)),build:n(i(1,60)),range:n(i(3,12))}),gas:m("none","low","normal","high","only"),limit:i(f.limit[0],f.limit[1],!0),art:n(Z),sound:X}),Te=p("BuildingDef",{name:n(o),desc:n(o),role:n(m("townhall","supply","gas","production","tech","research","defense","utility")),footprint:n(m("small","medium","large")),techLevel:i(2,3,!0),upgradeOf:w("buildings"),requires:y(w("buildings")),trains:y(w("units")),hp:n(i(1,3e3)),armor:n(b(f.armor)),shields:b(f.shields),weapons:y(N,0,2),aura:K,detector:g,cargo:i(1,8,!0),field:i(2,10),spread:i(2,14),uproot:w("units"),gas:m("none","low","normal","high","only"),art:n(Y),sound:X}),Oe=p("ResearchDef",{name:n(o),desc:n(o),at:n(w("buildings")),tier:n(i(1,3,!0)),requires:y(w("buildings")),unit:n(w("units")),stats:l({hp:i(1,300),armor:i(1,3),shields:i(1,200),speed:i(.1,2),sight:i(1,4),range:i(.5,3)}),unlocks:o}),je=p("RaceDef",{id:n(o),name:n(o),desc:n(o),theme:n(o),emblem:n(Y),fx:p("RaceFx",{hit:O,cast:O,death:O,ground:O}),mechanics:n(p("RaceMechanics",{build:n(m("construct","crew","summon","morph")),production:n(m("queue","eggs")),placement:n(m("anywhere","field","ground")),sustain:n(m("repair","shields","regenerate")),heroes:m("tech","free")})),worker:n(w("units")),townhall:n(w("buildings")),units:n({t:"record",of:{t:"lazy",get:()=>({t:"boolean"})}}),buildings:n({t:"record",of:{t:"lazy",get:()=>({t:"boolean"})}}),research:n({t:"record",of:{t:"lazy",get:()=>({t:"boolean"})}})}),Ee={hitpoints:"hp",health:"hp",life:"hp",maxhp:"hp",hit_points:"hp",shield:"shields",mana:"energy",movespeed:"speed",movementspeed:"speed",move_speed:"speed",vision:"sight",sightrange:"sight",los:"sight",defense:"armor",armour:"armor",food:"supply",pop:"supply",population:"supply",weapon:"weapons",attack:"weapons",attacks:"weapons",skills:"abilities",spells:"abilities",ability:"abilities",spell:"abilities",description:"desc",producedby:"from",trainedat:"from",builtfrom:"from",requirements:"requires",prerequisites:"requires",sprite:"art",graphics:"art",sounds:"sound",sfx:"sound",dmg:"damage",attackrange:"range",cd:"cooldown",attackspeed:"cooldown",target:"targets",aoe:"splash",radius:"r",color:"fill",colour:"fill"},ne={cost:"costs are computed from the unit's stats, weapons, abilities and tier (that is how balance works).",minerals:"the mineral cost is computed from the unit's strength.",gas:'is the gas share ("none" | "low" | "normal" | "high"), not an amount.',price:"prices are computed from the unit's strength.",buildtime:"build time is computed from the unit's price.",buildTime:"build time is computed from the unit's price.",time:"build time is computed from the unit's price."},ue=e=>typeof e=="string"?`'${e}'`:String(e),x=e=>typeof e=="string"?`'${e}'`:Array.isArray(e)?"an array":e===null?"null":typeof e=="object"?"an object":`${typeof e} ${String(e)}`,M=e=>{switch(e.t){case"number":return"a number";case"string":return"a string";case"ref":return`the id of a ${te[e.to]}`;case"boolean":return"true or false";case"enum":return`one of ${e.values.map(ue).join(", ")}`;case"array":case"tuple":return"an array";case"numOrPair":return"a number or [start, end]";case"color":return"a colour like '#a0522d'";case"paint":return"a colour like '#a0522d' or 'team' / 'team-dark' / 'team-light'";case"lazy":return M(e.get());case"object":case"record":case"tagged":return"an object";default:return e}};function J(e,t){const r=(t&&typeof t=="object"?t[e.tag]:void 0)??e.default;return typeof r=="string"&&Object.hasOwn(e.variants,r)?e.variants[r]:void 0}function $(e,t,r,a,s,d){const T=s.length?s.map(u=>typeof u=="number"?`[${u}]`:u).join(".").replace(/\.\[/g,"["):d,h=`'${T}' in ${d}`;switch(t.t){case"lazy":return $(e,t.get(),r,a,s,d);case"number":{if(typeof e!="number"||!Number.isFinite(e))return r.error("SW1002",a,s,`${h} must be a number, got ${x(e)}.`,typeof e=="string"&&e.trim()!==""&&!Number.isNaN(Number(e))?`Write ${Number(e)} without quotes.`:`Use a number${t.min!==void 0?` between ${t.min} and ${t.max}`:""}.`);if(t.int&&!Number.isInteger(e))return r.error("SW1003",a,s,`${h} must be a whole number, got ${e}.`,`Use ${Math.round(e)}.`);if(t.min!==void 0&&e<t.min||t.max!==void 0&&e>t.max){const u=e<(t.min??-1/0)?t.min:t.max;return r.error("SW1003",a,s,`${h} is ${e}; allowed range is ${t.min} to ${t.max}.`,`Use ${u} (the ${e<u?"minimum":"maximum"}) or a value in range.`)}return}case"string":case"ref":return typeof e!="string"?r.error("SW1002",a,s,`${h} must be a string, got ${x(e)}.`,"Write it in quotes."):(t.t==="ref"||t.nonEmpty)&&!e.trim()?r.error("SW1006",a,s,`${h} must not be empty.`,`Write a short ${s.at(-1)==="desc"?"description":"value"}.`):void 0;case"boolean":return typeof e!="boolean"?r.error("SW1002",a,s,`${h} must be true or false, got ${x(e)}.`):void 0;case"enum":return t.values.some(u=>u===e)?void 0:r.error("SW1005",a,s,`${h} is ${x(e)}, which isn't allowed.`,typeof e=="string"?G(e,t.values.map(String),"Allowed values"):`Use ${M(t)}.`);case"paint":{const u=c=>typeof c=="string"&&(/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(c)||["team","team-dark","team-light"].includes(c));if(u(e))return;if(e&&typeof e=="object"&&!Array.isArray(e)){const c=e,k=()=>{if(!Array.isArray(c.stops)||c.stops.length!==2){r.error("SW1002",a,[...s,"stops"],`'stops' in ${d} must be [startColour, endColour].`);return}c.stops.forEach((R,j)=>{u(R)||r.error("SW4003",a,[...s,"stops",j],`Gradient stop ${j} in ${d} is ${x(R)}, not a colour.`,`Use ${M(t)}.`)})};if(c.kind==="linear"){$(e,l({kind:n(o),from:n(A),to:n(A),stops:n(y(o,2,2))}),r,a,s,d),k();return}if(c.kind==="radial"){$(e,l({kind:n(o),x:n(v),y:n(v),r:n(i(.01,16)),stops:n(y(o,2,2))}),r,a,s,d),k();return}}return r.error("SW4003",a,s,`${h} is ${x(e)}, not a colour or gradient.`,`Use ${M(t)}, or linearGradient / radialGradient.`)}case"color":return typeof e=="string"&&/^#[0-9a-f]{6}$/i.test(e)?void 0:r.error("SW4003",a,s,`${h} is ${x(e)}, not a colour.`,`Use ${M(t)}.`);case"numOrPair":if(typeof e=="number")return $(e,i(t.min,t.max),r,a,s,d);if(Array.isArray(e)&&e.length===2){e.forEach((u,c)=>$(u,i(t.min,t.max),r,a,[...s,c],d));return}return r.error("SW1002",a,s,`${h} must be ${M(t)}, got ${x(e)}.`);case"tuple":if(!Array.isArray(e)||e.length!==t.of.length)return r.error("SW1002",a,s,`${h} must be an array of ${t.of.length} values, got ${x(e)}.`,"Write it as [x, y].");t.of.forEach((u,c)=>$(e[c],u,r,a,[...s,c],d));return;case"array":if(!Array.isArray(e))return r.error("SW1002",a,s,`${h} must be an array, got ${x(e)}.`,"Wrap it in [ ].");if(t.min!==void 0&&e.length<t.min)return r.error("SW1007",a,s,`${h} needs at least ${t.min} item${t.min===1?"":"s"}, has ${e.length}.`);if(t.max!==void 0&&e.length>t.max)return r.error("SW1007",a,s,`${h} has ${e.length} items; the maximum is ${t.max}.`,`Remove ${e.length-t.max}.`);e.forEach((u,c)=>$(u,t.of,r,a,[...s,c],d));return;case"record":if(!e||typeof e!="object"||Array.isArray(e))return r.error("SW1002",a,s,`${h} must be an object, got ${x(e)}.`);for(const[u,c]of Object.entries(e))t.of.t==="lazy"&&t.of.get().t==="boolean"||$(c,t.of,r,a,[...s,u],d);return;case"tagged":{if(!e||typeof e!="object")return r.error("SW1002",a,s,`${h} must be an object with '${t.tag}', got ${x(e)}.`);const u=e[t.tag],c=J(t,e);return c?$(e,c,r,a,s,d):r.error("SW1005",a,[...s,t.tag],`${h} has ${t.tag} ${x(u)}, which isn't allowed.`,G(String(u),Object.keys(t.variants),`Allowed ${t.tag} values`))}case"object":{if(!e||typeof e!="object"||Array.isArray(e))return r.error("SW1002",a,s,`${h} must be an object, got ${x(e)}.`,"Write it as { ... }.");const u=e;for(const[c,k]of Object.entries(t.fields)){if(u[c]===void 0){k.required&&r.error("SW1001",a,s,`${s.length?h:d} is missing required field '${c}'.`,`Add ${c}: <${M(k.spec)}>.`);continue}$(u[c],k.spec,r,a,[...s,c],d)}for(const c of Object.keys(u)){if(c in t.fields)continue;const k=`${s.length?`'${T}' of `:""}${d}`;if(ne[c]&&"tier"in t.fields){r.error("SW1008",a,[...s,c],`'${c}' can't be set on ${k}: ${ne[c]}`,`Remove '${c}'. Run 'slop check --prices' to see the computed value.`);continue}const R=Ee[c.toLowerCase()],j=R&&R in t.fields?`Did you mean '${R}'?`:G(c,Object.keys(t.fields),"Known fields");r.error("SW1004",a,[...s,c],`Unknown field '${c}' in ${k}.`,j)}return}}}function C(e,t,r=[]){if(e==null)return[];switch(t.t){case"lazy":return C(e,t.get(),r);case"ref":return[{to:t.to,id:e,path:r}];case"array":return Array.isArray(e)?e.flatMap((a,s)=>C(a,t.of,[...r,s])):[];case"tuple":return Array.isArray(e)?t.of.flatMap((a,s)=>C(e[s],a,[...r,s])):[];case"object":return typeof e=="object"?Object.entries(t.fields).flatMap(([a,s])=>C(e[a],s.spec,[...r,a])):[];case"record":return typeof e=="object"?Object.entries(e).flatMap(([a,s])=>C(s,t.of,[...r,a])):[];case"tagged":{const a=J(t,e);return a?C(e,a,r):[]}default:return[]}}function ze(e){const t={},r={};let a=null,s=null,d=null;const T=u=>{a&&d&&((t[a]??={})[u]=d),d=null};for(const u of e.split(`
`)){const c=u.trim(),k=/^(?:export )?(?:interface|type) (\w+)(?:<.*?>)?(?: extends ([\w, ]+))?/.exec(u);if(k){a=k[1],k[2]&&(r[a]=k[2].split(",").map(E=>E.trim())),d=null;continue}if(s){const E=c.includes("*/");s.push(c.replace(/\*\/.*$/,"").replace(/^\*\s?/,"")),E&&(d=s.join(" ").replace(/\s+/g," ").trim(),s=null);continue}if(c.startsWith("/**")){const E=c.slice(3);E.includes("*/")?d=E.replace(/\*\/.*$/,"").trim():s=[E.trim()];continue}const R=/^ {2}(\w+)\??:/.exec(u);R&&T(R[1]);const j=/^ {2}\| \(?(?:\w+ & )?\{ (?:kind|shape): '(\w+)'/.exec(u);j&&T(j[1]),u.startsWith("}")&&(a=null)}const h=u=>t[u]=Object.assign({},...(r[u]??[]).map(h),t[u]);for(const u of Object.keys(r))h(u);return t}const D=e=>e.t==="lazy"?D(e.get()):e;function de(e,t){const r=D(e);return r.t==="object"?r:r.t==="tagged"?J(r,{[r.tag]:t})??null:null}function Ie(e,t,r){const a=D(e);switch(a.t){case"array":return a.of;case"tuple":return a.of[Number(t)];case"record":return a.of;case"numOrPair":return{t:"number",min:a.min,max:a.max};default:return a.t==="tagged"&&t===a.tag?{t:"enum",values:Object.keys(a.variants)}:de(a,r)?.fields[String(t)]?.spec}}const I=e=>String(+e.toFixed(3));function P(e,t=0){const r=D(e);switch(r.t){case"number":return`${r.int?"whole number":"number"}${r.min!==void 0&&r.max!==void 0?` ${I(r.min)}..${I(r.max)}`:""}`;case"string":return"string";case"ref":return`${te[r.to]} id`;case"boolean":return"boolean";case"enum":return r.values.map(ue).join(" | ");case"array":{const a=r.max!==void 0?` (${r.min?`${r.min}..`:"max "}${r.max})`:"",s=P(r.of,t+1);return`${s.includes(" | ")?`(${s})`:s}[]${a}`}case"tuple":return`[${r.of.map(a=>P(a,t+1)).join(", ")}]`;case"record":return`{ [id]: ${P(r.of,t+1)} }`;case"numOrPair":return`number ${I(r.min)}..${I(r.max)} or [start, end]`;case"color":return"'#rrggbb'";case"paint":return"'#rrggbb' | 'team' | 'team-dark' | 'team-light' | gradient";case"tagged":return r.name??`{ ${r.tag}: ... }`;case"object":return r.name?r.name:t>1?"{ ... }":`{ ${Object.entries(r.fields).map(([a,s])=>`${a}${s.required?"":"?"}: ${P(s.spec,t+1)}`).join("; ")} }`;case"lazy":return P(r.get(),t);default:return r}}function He(e,t,r){const a=de(e,r);return a?Object.entries(a.fields).map(([s,d])=>({key:s,spec:d.spec,required:!!d.required,type:P(d.spec),doc:a.name&&t[a.name]?.[s]||void 0})):[]}function Le(e,t,r){const a=D(e);if(a.t!=="tagged")return;const s=a.variants[t]?.name;return a.name&&r[a.name]?.[t]||s&&r[s]?.[a.tag]||void 0}function B(e){const t=D(e);switch(t.t){case"number":return t.min!==void 0&&t.max!==void 0?t.min>0?t.min:Math.min(1,t.max):0;case"string":return"new";case"ref":return"";case"boolean":return!0;case"enum":return t.values[0];case"array":return Array.from({length:t.min??0},()=>B(t.of));case"tuple":return t.of.map(B);case"record":return{};case"numOrPair":return t.min;case"color":return"#ffdc78";case"paint":return"team";case"tagged":{const[r,a]=Object.entries(t.variants)[0];return{...B(a),[t.tag]:r}}case"object":return Object.fromEntries(Object.entries(t.fields).filter(([,r])=>r.required).map(([r,a])=>[r,B(a.spec)]));case"lazy":return B(t.get());default:return t}}const Ne=[{title:"Unit",spec:Ae},{title:"Weapon",spec:N},{title:"Ability",spec:oe},{title:"Effect",spec:S},{title:"Status",spec:F},{title:"Aura",spec:K},{title:"Fx",spec:O},{title:"Mode",spec:ce},{title:"Sprite",spec:Z},{title:"Drawing",spec:le},{title:"Picture",spec:Y},{title:"Sounds",spec:X},{title:"Building",spec:Te},{title:"Research",spec:Oe},{title:"Race",spec:je}],Ge=`// The Slop War content contract. Everything a race, unit or building can be is described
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
   *  'crew': like 'construct', but up to 3 workers share a site; each one after the first adds 40 % speed.
   *  'summon': the worker starts it and is free immediately; it builds itself.
   *  'morph': the worker is consumed and becomes the building.
   *  What the worker gives up (its mining time, or itself) comes off the building's price. */
  build: 'construct' | 'crew' | 'summon' | 'morph';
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
  /** How many heroes may be out at once (always one of each).
   *  'tech' (default): one per tech level.
   *  'free': all of them. */
  heroes?: 'tech' | 'free';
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
  /** Minerals its owner gains for each attack that hits an enemy building. */
  loot?: number;
  /** Drawn projectile; omitted = instant hit (beam, bite, bullet). */
  projectile?: { speed: number; look: ProjectileLook };
  /** What its hits throw. Default: the race's \`fx.hit\`. */
  fx?: Fx;
}

/** \`shell\`, \`spit\`, \`stone\`, \`axe\` and \`firepot\` fly in an arc; the others fly straight. */
export type ProjectileLook =
  | 'bullet' | 'shell' | 'spit' | 'feather' | 'bubble' | 'spike' | 'orb' | 'beam' | 'pea' | 'firepea'
  | 'axe' | 'stone' | 'icicle' | 'leaf' | 'firepot' | 'spirit';

/** What an effect is made of: it decides the particles, how they move, and the mark they leave. */
export type FxMatter =
  | 'sparks' | 'splinters' | 'goo' | 'petals' | 'leaves' | 'feathers' | 'stars'
  | 'snow' | 'embers' | 'bones' | 'dust' | 'wax' | 'mist' | 'lightning' | 'pixels';
export interface Fx {
  matter: FxMatter;
  color: Color;
  /** Colour of its light. Default: \`color\`. */
  glow?: Color;
}
/** A race's effects. A weapon, ability or aura with its own \`fx\` wins over these. */
export interface RaceFx {
  hit?: Fx;
  cast?: Fx;
  death?: Fx;
  /** What its ground is made of (placement: 'ground'). */
  ground?: Fx;
}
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
  /** Heals for this share of the damage it deals. */
  leech?: number;
  /** Extra energy per second. */
  energy?: number;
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
  /** \`uses: 'corpses'\` raises fresh bodies within 4 tiles instead: one unit per body, up to \`count\`. */
  | { kind: 'summon'; unit: U; count: number; duration?: number; uses?: 'corpses' }
  | { kind: 'pull'; distance: number }
  | { kind: 'push'; distance: number }
  | { kind: 'blink'; distance: number }
  | { kind: 'reveal'; radius: number; duration: number }
  /** Switch to one of the unit's \`modes\`, or back to its normal stats with 'base'. */
  | { kind: 'mode'; to: string };

export type AbilityTarget = 'self' | 'point' | 'unit' | 'ally' | 'enemy';

/** The hero levels that open something new. Effects follow the tiers: level 1 like tier 1, 3 like tier 2, 5 like tier 3. */
export type HeroStep = 1 | 3 | 5;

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
  /** Hero level that opens it (heroes only). Default 1. */
  level?: HeroStep;
  /** Cast automatically when useful (heals, auras). */
  autocast?: boolean;
  /** What its cast, zone and hits are made of. Default: the race's \`fx.cast\`. */
  fx?: Fx;
}

/** Continuous status aura emitted around a unit or defense/utility building. Several sources of the same aura count once. */
export interface Aura {
  /** Radius in tiles. */
  radius: number;
  affects: 'allies' | 'enemies' | 'all';
  status: Status;
  only?: Ability['only'];
  /** Hero level that opens it (heroes only). Default 1. */
  level?: HeroStep;
  /** What it is made of. Default: the race's \`fx.cast\`. */
  fx?: Fx;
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
  /** Squash and stretch: 1.2 is taller and thinner, 0.8 is flat and wide. */
  stretch?: number;
  /** Opacity multiplier 0..1. */
  alpha?: number;
}
/** Motion eases smoothly through its keys; two keys alone move at an even pace. */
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
  /** Can't be targeted, damaged or affected. Either a summon with a \`duration\` (e.g. a steerable blast whose \`onDeath\` fires when its
   * time runs out), or a flyer that only watches: no weapons, abilities, modes, aura, hangar or cargo. */
  invulnerable?: boolean;
  /** Continuous status aura around this unit. */
  aura?: Aura;
  /** Gains levels 1 to 6 from enemies that die near it: +10 % health and damage a level, and what \`level\` opens.
   * One of each at a time, 1 hero per tech level (see \`RaceMechanics.heroes\`). A fallen hero is trained again for 60 % of the price and keeps its level.
   * Heroes slowly heal by themselves. */
  hero?: boolean;
  /** Status it has while it is night (maps with a day and night cycle). Priced at half. */
  night?: Status;
  /** Its back is open: weapons that hit it from the rear third deal this much more (0.5 = +50 %). Lowers its price. */
  openBack?: number;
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
  /** The unit it becomes when it pulls up its roots, to walk and root again anywhere it fits. That unit has no
   * \`from\`, uses 0 supply and may be worth at most 1.25 times the building's cost. */
  uproot?: U;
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
  /** Default look of its hits, casts, deaths and ground. */
  fx?: RaceFx;
  mechanics: RaceMechanics;
  worker: U;
  townhall: B;
  units: Readonly<Record<U, UnitDef<U, B, R>>>;
  buildings: Readonly<Record<B, BuildingDef<U, B, R>>>;
  research: Readonly<Record<R, ResearchDef<U, B>>>;
}
`;export{L as A,Pe as B,Ne as C,ve as F,he as H,qe as I,We as R,me as T,Ce as U,De as a,je as b,Be as c,G as d,te as e,Me as f,ge as g,Ue as h,Ae as i,Te as j,Oe as k,D as l,Le as m,He as n,Ie as o,ze as p,P as q,C as r,Fe as s,Ge as t,B as u,$ as v};
