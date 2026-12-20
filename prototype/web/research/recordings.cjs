/* Decode only the first 20 s. A match concerns rate, never the beat phase, feel or harmony. */
const fs=require('node:fs'),{execFileSync}=require('node:child_process'),path=require('node:path'),crypto=require('node:crypto');
const inFolder=process.argv[2], manifest=require('./clips.json');
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const ear=require.resolve('../dist/ear.js');require(ear);
const {Pulse,Ear,median}=global.OpenJam;
const round=x=>Number(x.toFixed(2));
const scores={ear:hash(ear),hz:44100,tolerancePercent:4,maxSeconds:20};
for(const [set,files] of Object.entries(manifest)){
 scores[set]=files.map(([uri,target],i)=>{
  const file=path.join(inFolder,set==='development'?'':'unseen','preview'+i+'.mp3');
  if(!fs.existsSync(file))return {uri,target,available:false};
  const a=execFileSync('ffmpeg',['-loglevel','error','-i',file,'-t','20','-ac','1','-ar','44100','-f','f32le','pipe:1'],{maxBuffer:4400000});
  const wave=new Float32Array(a.buffer,a.byteOffset,a.length/4);
  const values=[],clock=new Pulse(),mic=new Ear(44100,{onHit:(t,w)=>clock.hit(t,w)});
  let match=0,first=null,frames=0;
  for(let k=0;k<wave.length;k+=512){
    mic.push(wave.subarray(k,k+512),k/44100);clock.tick((k+512)/44100);frames++;
    if(!clock.p)continue;
    if(first===null)first=round((k+512)/44100);
    values.push(clock.bpm);if(Math.abs(clock.bpm/target-1)<=.04)match++;
  }
  return {uri,target,available:true,sha256:hash(file),duration:round(wave.length/44100),first,trackedSeconds:round(values.length*512/44100),
    medianWhileTracked:values.length?round(median(values)):null,withinWhenTracked:values.length?round(match/values.length):null,
    fractionOfEntireClipWithin:round(match/frames),samples:values.length,frames,match};
 })
}
console.log(JSON.stringify(scores,null,2));
