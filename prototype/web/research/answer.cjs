/* Eight invitations. All eight consecutive Qwen upper / TwIL lower takes,
   two performances with the same words and instrument mix. The second traversal
   enforces the exercise's one explicit rule on the four reply pitches. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {mix}=require('./studio.cjs');
const J=global.OpenJam,dir=process.argv[3];
function load(name){return require('./takes/encore/'+name+'.json').samples}
const high=load('Qwen2.5-3B').filter(r=>r.role==='upper');
const low=load('TwIL-8B-direct').filter(r=>r.role==='lower');
const period=60/96,events=[],marks=[],passages=[];
const diatonic=[0,2,4,5,7,9,11];
const midi=(d,root=62)=>root+12*Math.floor((d-1)/7)+diatonic[((d-1)%7+7)%7];
const step=(cue,j)=>({rise:[0,1,2,4],fall:[4,2,1,0],hold:[2,2,2,2],turn:[2,4,2,4]})[cue]?.[j];
function answer(a){
 if(a.every(v=>v===a[0]))return 'hold';
 if(a.slice(1).every((v,j)=>v>a[j]))return 'fall';
 if(a.slice(1).every((v,j)=>v<a[j]))return 'rise';
 if(a[0]===a[2]&&a[1]===a[3])return 'turn';
 throw Error('Unsupported exercise');
}
function put(v,n,t,d,g,x,lane){
  events.push({...J.event(v,n,.16+t*period,d*period,g,x,'exercise'),lane})
}
const bass=[2,4,5,1,6,6,4,2],answerBass=[5,2,1,6,4,2,5,5];
function phrase(i,offset,regulated){
 const u=high[i],l=low[i];
 assert.equal(u.key,l.key);
 const input=u.request.messages[0].content.match(/time order: ([0-9, ]+)\./)[1].split(', ').map(Number);
 assert.equal(answer(input),u.expected);assert.equal(u.expected,l.expected);
 assert(l.request.messages[0].content.includes('time order: '+input.join(', ')+'.'));
 let local=[];
 const callBass=bass[i],root=answerBass[i];
 const anchor=(t,b)=>{
  put('organ',midi(b,38),offset+t,1.84,.145,-.02,'Pedal');
  put('organ',midi(b+4,38),offset+t+2,1.16,.096,0,'Pedal');
  put('organ',midi(b+2,50),offset+t+3,.76,.081,.14,'Inner');
 };
 anchor(0,callBass);anchor(4,root);
 // Every even-numbered scene is heard from the other side of the room.
 for(let j=0;j<4;j++){
  put('harpsichord',midi(input[j],74),offset+j,j===3?.92:.69,j?.243:.301,i%2?-.22:.22,'Call');
  if(j===1||j===3)put('guitar',midi(callBass+4,50),offset+j+.5,.38,.19,-.12,'Pulse')
 }
 for(const [r,upper] of [[u,true],[l,false]]){
  const original=r.answer.split('\n')[2];
  const cue=regulated?answer(input):original;
  const voice=upper?'piano':'guitar',which=upper?'Upper':'Lower';
  const pitch=[];
  for(let j=0;j<4;j++){
   const k=step(cue,j);
   if(k===undefined)continue;
   const d=root+(upper?2:0)+k,degree=midi(d,upper?62:50);
   const line=Math.floor(j/2),density=Math.min(16,r.words[line]);
   const dur=(upper?.48:.38)+density*(upper?.064:.027);
   const time=offset+4+j+(upper?.018:0);
   pitch.push(degree);
   const tone=upper?.302:.273;
   put(voice,degree,time,Math.min(.96,dur),tone*(j%2?.83:1),upper?-.38:.35,which);
   // Extra unstressed syllables are a quiet afterbeat on the same pitch.
   if(density>(upper?4:8)&&j!==3&&(!upper||j===1)){
     put(voice,degree,time+(upper?.74:.55),.21,tone*.46,upper?-.38:.35,which)
   }
  }
  if(pitch.length)assert.equal(({rise:'fall',fall:'rise',hold:'hold',turn:'turn'})[answer(pitch)],cue);
  local.push({chair:which,model:upper?'Qwen2.5 3B':'TwIL 8B direct',formPass:r.passed,lines:r.answer.split('\n').slice(0,2),wordCounts:r.words,offered:original||null,played:cue||null,midiAnchors:pitch});
 }
 passages.push({scene:u.key,ruleEnforced:regulated,atSeconds:offset*period+.16,heights:input,expected:u.expected,answers:local});
}
for(let round=0;round<2;round++){
 const start=round*70;
 for(let i=0;i<8;i++)phrase(i,start+i*8,!!round);
 // A cadence to separate the two readings.
 for(const [j,d] of [1,3,5,8].entries())
  put('piano',midi(d,62),start+64+j*.094,2.65-j*.14,.22,-.15,'Upper');
 put('organ',38,start+64,2.79,.22,0,'Pedal');
 put('guitar',50,start+64.04,2.62,.24,.24,'Lower');
}
events.sort((a,b)=>a.time-b.time);
marks.push({time:.16,p:period,meter:4});
const length=138*period;
const val={title:'Eight Invitations',beatsPerMinute:96,secondStart:passages[8].atSeconds,length,passages};
if(process.argv[2]==='score'){
 fs.writeFileSync(path.join(dir,'Eight-Invitations.mid'),J.midi(events,marks,'Eight Invitations'));
 fs.writeFileSync(path.join(dir,'Eight-Invitations.json'),JSON.stringify(val,null,2)+'\n');
 console.log('Eight invitations',val.secondStart,events.length,'attacks')
} else if(process.argv[2]==='sound')process.stdout.write(Buffer.from(mix(events,length,.19).buffer));
else console.log(JSON.stringify(val));
