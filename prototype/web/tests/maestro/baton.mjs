// Shared score-office protocol for the private Worker, portable instrument
// and the SQLite rehearsal host. All actions have a fixed vocabulary.
export const SECTIONS=['strings','winds','brass','percussion','keys','circle'];
export const LABELS=['Strings','Woodwinds','Brass','Percussion','Harps & keys','Drum circle'];
export const BOUNDS=[0,72,96,120,132,144,150];
export const STYLES=['sing','light','swell','pulse'];
export const CURVES=['room','ensemble','dance','ending'];
export const LIFE=120000;
export const PERMIT=180000;
export const TUNING={level:[12,115],attack:[40,210],release:[35,200],tone:[-32,32],cents:[-10,10]};
export const PATCH={level:100,attack:100,release:100,tone:0,cents:0};
export function office(){
 return {version:1,rev:0,holder:null,until:0,arm:0,cue:null,next:1,guests:[],lessons:[],editions:0,
  profiles:{},independent:[],circle:true,recall:true,location:null}
}
function reject(msg='Check the marked rehearsal settings.'){throw Error(msg)}
function validNumber(x,a,b){if(!Number.isSafeInteger(x)||x<a||x>b)reject();return x}
function listed(x,a){return a.includes(x)?x:reject()}
function checkFields(q,allowed){
 if(!q||typeof q!=='object'||Array.isArray(q)||Object.keys(q).some(k=>!allowed.includes(k)))reject('Unknown rehearsal fields.')
}
export function current(input,now){
 const s=JSON.parse(JSON.stringify(input));
 if(now>=s.arm)s.arm=0;
 if(now>=s.until||s.holder==='plugin'&&!s.arm){s.holder=null;s.until=0;s.cue=null}
 return s
}
export function deskFamily(i){
 validNumber(i,1,150);return BOUNDS.findIndex(x=>x>=i)-1
}
export function seats(areas){
 return areas.flatMap(k=>{const i=SECTIONS.indexOf(k);return Array.from({length:BOUNDS[i+1]-BOUNDS[i]},(_,n)=>BOUNDS[i]+n+1)})
}
export function recommend(s){
 // A new voice can choose its desk. Auto balances the volunteers, in this order.
 const candidates=['winds','strings','keys','brass','percussion','circle'];
 return candidates.map(key=>({key,n:s.guests.filter(o=>o.section===key).length}))
  .sort((a,b)=>a.n-b.n)[0].key
}
export function readCue(q){
 const {scope,style,tempo}=q;
 if(!Array.isArray(scope)||!scope.length||scope.length>6||new Set(scope).size!==scope.length)reject('Select at least one section, once each.');
 const result={scope:scope.map(k=>listed(k,SECTIONS)),style:listed(style,STYLES),tempo:validNumber(tempo,64,128)};
 for(const [k,[lo,hi]] of Object.entries(TUNING))result[k]=validNumber(q[k]===undefined?PATCH[k]:q[k],lo,hi);
 if(q.parts!==undefined){
  if(!Array.isArray(q.parts)||q.parts.length>6||!q.parts.length)reject('Supply up to six section gestures.');
  const names=new Set();
  result.parts=q.parts.map(part=>{
   checkFields(part,['section','style',...Object.keys(TUNING)]);
   const area=listed(part.section,result.scope);
   if(names.has(area))reject('Give a section only one gesture per cue.');
   names.add(area);
   const g={section:area};
   if('style'in part)g.style=listed(part.style,STYLES);
   for(const [k,[lo,hi]]of Object.entries(TUNING))if(k in part)g[k]=validNumber(part[k],lo,hi);
   if(Object.keys(g).length===1)reject('Set one or more parameters for each section.');
   return g
  })
 }
 return result
}
// A single baton can shape different sections in the same pair of beats.
export function forSection(cue,family){
 const part=cue?.parts?.find(a=>a.section===SECTIONS[family]);
 return part?{...cue,...part}:cue
}
function controlled(s,who,now){
 if(!s.holder||s.holder!==who||s.until<=now)reject('Take the baton before cueing. Check whether it has expired.');
}
function release(s){s.cue=null;s.holder=null;s.until=0}
// Learning retains a relative example, independent of the guest's voice or key.
export function remember(s,context){
 const c=s.cue;
 if(!c)reject('Give a cue before teaching it.');
 checkFields(context,['entry','dance','ending','busy']);
 for(const k of ['entry','dance','ending','busy'])if(typeof context[k]!=='boolean')reject('Choose a complete musical example.');
 const learned=JSON.parse(JSON.stringify(c));
 const changed=seats(c.scope).filter(i=>!s.independent.includes(i));
 if(!changed.length)reject('The selected musicians have chosen independent control.');
 // Store reusable settings by chair. Gain and tempo remain part of the example.

 s.lessons.push({number:++s.editions,context:{...context},cue:learned,chairs:changed});
 s.lessons=s.lessons.slice(-12);rebuild(s)
}
function rebuild(s){
  s.profiles={};
  for(const l of s.lessons)for(const i of l.chairs){
   const c=forSection(l.cue,deskFamily(i));
   s.profiles[i]={attack:c.attack,release:c.release,tone:c.tone,cents:c.cents,edition:l.number}
  }
}
export function recognize(s,features){
 if(!s.recall)return null;
 const distance=l=>Number(l.context.entry!==features.entry)*6+Number(l.context.ending!==features.ending)*5+
  Number(l.context.dance!==features.dance)*3+Number(l.context.busy!==features.busy);
 // Arrival and ending each matter more than a change in density.
 const eligible=s.lessons.filter(l=>distance(l)<=1&&l.chairs.some(i=>!s.independent.includes(i)));
 return eligible.sort((a,b)=>distance(a)-distance(b)||b.number-a.number)[0]||null
}
export function advance(state,q,who,now){
 if(!Number.isSafeInteger(now)||now<1)reject();
 const s=current(state,now);
 if(!['desk','plugin'].includes(who))reject();
 if(!q||q.rev!==s.rev)reject('This score has changed. Read its new revision before trying again.');
 const k=q.action;
 const fields=(...a)=>checkFields(q,['rev','action',...a]);
 if(who==='plugin'&&(!s.arm||!['take','cue','return'].includes(k)))reject('The player must invite the plug-in from the podium first.');
 switch(k){
 case 'invite':
  fields();if(s.holder)reject('Return the baton before inviting the plug-in.');
  s.arm=now+PERMIT;break;
 case 'close':
  fields();s.arm=0;if(s.holder==='plugin')release(s);break;
 case 'take':
  fields();if(s.holder)reject('One conductor already holds the baton.');
  if(who==='desk')s.arm=0;
  s.holder=who;s.until=Math.min(now+LIFE,who==='plugin'?s.arm:Infinity);s.cue=null;break;
 case 'cue':
  fields('scope','style','tempo','parts',...Object.keys(TUNING));controlled(s,who,now);
  s.cue=readCue(q);
  if(!seats(s.cue.scope).some(i=>!s.independent.includes(i)))reject('No available chair in the selected sections.');
  break;
 case 'save':
  fields('context');if(who!=='desk'||!s.holder)reject('An active cue is needed to save a lesson.');
  remember(s,q.context);break;
 case 'return':
  fields();if(who==='plugin')controlled(s,who,now);
  if(!s.holder)reject('The model already holds the baton.');
  if(s.holder==='plugin')s.arm=0;release(s);break;
 case 'join':{
  fields('section','pattern');if(s.guests.length>=12)reject('All twelve guest parts are in use.');
  const section=q.section==='auto'?recommend(s):listed(q.section,SECTIONS);
  s.guests.push({id:s.next++,section,pattern:listed(q.pattern,['sustain','answer','flourish','rest'])});
  if(section==='circle')s.circle=true;
  break}
 case 'vary':{
  fields('id','pattern');
  const g=s.guests.find(x=>x.id===q.id);if(!g)reject('Choose an active chair.');
  g.pattern=listed(q.pattern,['sustain','answer','flourish','rest']);break}
 case 'leave':
  fields('id');if(!s.guests.some(x=>x.id===q.id))reject('Choose an active chair.');
  s.guests=s.guests.filter(x=>x.id!==q.id);break;
 case 'freedom':{
  fields('chair','independent');const i=validNumber(q.chair,1,150);
  if(typeof q.independent!=='boolean')reject();
  s.independent=s.independent.filter(n=>n!==i);
  if(q.independent)s.independent.push(i);break}
 case 'circle':case 'recall':
  fields('enabled');if(typeof q.enabled!=='boolean')reject();s[k]=q.enabled;break;
 case 'forget':
  fields('number');if(!s.lessons.some(l=>l.number===q.number))reject('Unknown lesson.');
  s.lessons=s.lessons.filter(l=>l.number!==q.number);
  rebuild(s);
  break;
 default:reject('Unknown podium action.')
 }
 s.rev++;return s
}
export function concise(s,now){
 const q=current(s,now);
 return {revision:q.rev,baton:q.holder||'model',authorizedUntil:q.arm||null,leaseEnds:q.until||null,
  cue:q.cue,guestCount:q.guests.length,independentChairs:q.independent.length,
  lessonCount:q.lessons.length,recall:q.recall,circle:q.circle}
}
