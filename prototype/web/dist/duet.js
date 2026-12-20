/* An eight-bar setting. Upper and lower lead parts know their own words.
   On the second pass each receives only the other chair's gesture. */
(function(G){
'use strict';
const J=G.OpenJam,{event,clip}=J;
const opening=[74,76,77,81],under=[50,52,55,57];
const cantus=[
 [74,76,77,81,79,77,76,74],[74,77,79,77,74,72,70,74],
 [72,74,77,79,81,79,77,76],[76,79,81,79,76,74,73,76],
 [77,76,74,69,72,74,76,77],[79,81,82,79,77,76,74,70],
 [76,77,76,73,74,76,77,79],[77,76,74,69,72,76,74,74]
];
const tenor=[
 [50,52,55,57,60,57,55,53],[53,55,58,57,55,53,50,48],
 [53,57,60,57,53,52,50,53],[52,50,49,52,55,52,49,45],
 [50,53,57,60,57,55,53,50],[55,58,62,58,57,55,53,50],
 [52,55,57,61,57,55,52,49],[50,52,53,57,55,53,52,50]
];
const middle=[[65,69,65],[65,62,65],[65,60,65],[64,61,64],[65,62,65],[67,62,70],[64,67,64],[65,64,62]];
const ground=[[38,45,41],[34,41,38],[41,36,41],[33,40,37],[38,45,41],[43,38,34],[33,40,37],[38,45,38]];
const schemas={rise:[0,1,3,4,5,6,7,5],fall:[5,4,3,2,1,0,1,0],hold:[0,0,0,4,4,4,2,2],turn:[2,3,2,1,2,1,0,1]};
// A phrase has an integer eighth- or sixteenth-note allocation. Fractions
// become expressive length and silence. Preserve all words in ordinary lines.
function lineSlots(line,upper,gesture){
  const words=line.trim().split(/\s+/).filter(Boolean),pieces=words.slice(0,upper?10:20);
  while(pieces.length<4)pieces.push('');
  const max=upper?27:31;
  const weights=pieces.map((w,i)=>1+.14*Math.min(w.length,9)+(i===pieces.length-1?1.95:0)+
    (/[,;:—]$/.test(w)?1.28:0)+(gesture==='hold'&&i%3===2?1.53:0));
  const sum=weights.reduce((x,y)=>x+y,0);
  let q=0,z=0;
  return pieces.map((w,i)=>{
    const prior=z;
    q+=weights[i];z=i+1+Math.round(q*(max-pieces.length)/sum);
    const slot=z-prior,breath=/[,;:—]$/.test(w)?.49:upper?.76:.88;
    return {on:prior,dur:slot*(gesture==='hold'?Math.min(1,breath+.21):breath),word:w,index:i}
  })
}
function setPoem(upper,lower,speed=84){
  const p=60/speed,events=[],marks=[],texts=[];
  const put=(voice,n,beat,dur,v,pan,lane,word='')=>{
    const e=event(voice,n,beat*p,dur*p,v,pan,'poets');e.lane=lane;e.word=word;events.push(e)
  };
  for(let b=0;b<8;b++){
    const start=b*4;marks.push({time:start*p,p,meter:4});
    const echo=b>=4,land=b===7;
    const a=middle[b],bass=ground[b];
    put('organ',a[0],start+.44,land?.85:1.48,.159,-.16,'Alto');
    put('organ',a[1],start+(land?1.33:2),land?.66:.85,.151,-.17,'Alto');
    put('organ',a[2],start+(land?2:3.07),land?2:.72,.14,-.16,'Alto');
    put('piano',bass[0],start,land?3.97:1.9,.44,.01,'Bass');
    if(!land){
      put('piano',bass[1],start+2,echo?1.36:.85,.29,-.03,'Bass');
      if(!echo||b===6)put('piano',bass[2],start+3.17,.68,.241,-.04,'Bass');
    }else put('organ',38,start+2,2,.145,0,'Bass')
  }
  for(const high of [true,false]){
    const me=high?upper:lower,you=high?lower:upper,part=high?'Soprano':'Tenor';
    const table=high?cantus:tenor;
    for(let i=0;i<4;i++){
      const phrase=me.lines[i%2],offset=i*8,reply=i>=2?you.gesture:null;
      const slots=lineSlots(phrase,high,reply);
      texts.push({beat:offset,high,index:i%2});
      let last=-1;
      for(let k=0;k<slots.length;k++){
        const s=slots[k],bar=Math.floor((offset+s.on/4)/4);
        const echoTime=reply&&high?0:high?.12:reply?.075:0;
        let t=offset+s.on/4+echoTime;
        const grid=table[bar];
        const pos=Math.floor(s.on%16/2);
        let pick=reply?schemas[reply][pos]:pos;
        if(last===pick&&reply!=='hold')pick=Math.min(7,pick+1);
        let n=grid[pick];last=pick;
        if(i===0&&k<4)n=(high?opening:under)[k];
        let d=s.dur/4;
        const terminal=i===3&&k===slots.length-1;
        if(terminal){n=high?74:50;d=32-t}
        if(i===1&&k===slots.length-1)n=high?73:52;
        const strength=(high?.34:.32)+.011*Math.min(s.word.length,8)+(k===0?.07:0)-(reply==='hold'?.04:0);
        put(high?'piano':'harpsichord',n,t,Math.min(3.5,d),strength,high?-.43:.39,part,s.word);
      }
    }
  }
  events.sort((a,b)=>a.time-b.time);
  return {events,marks,texts,p,length:p*32+.19}
}
Object.assign(J,{lineSlots,setPoem});
})(globalThis);
