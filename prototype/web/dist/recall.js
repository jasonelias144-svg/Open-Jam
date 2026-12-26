/* Open Jam. Numerical port of the cue matching, linked incubation and
   synthesis in Glion inner_theater/subconscious_lake.py at 69c4485.
   CC0 source, see THIRD_PARTY.md. Only this task's controlled token
   vocabulary, fixed parameters and a fresh query per column. Glion
   divides by the query's cue count; dividing by records[0].cues.length
   gives the same result only because every record and query here
   carries the same seven distinct cues. */
(function(G){
'use strict';
function choose(records,hits,levels){
  const total=records[0].cues.length;
  if(hits.some(m=>m.length>=total*.85))return null;
  const used=[],covered=new Set();
  let amount=0;
  while(used.length<3){
    let best=-1,gain=0;
    for(let i=0;i<records.length;i++){
      if(levels[i]<.22||used.includes(i))continue;
      const fresh=hits[i].filter(v=>!covered.has(v)).length;
      if(fresh&&fresh+.5*levels[i]>gain){best=i;gain=fresh+.5*levels[i]}
    }
    if(best<0)break;
    used.push(best);
    for(const h of hits[best])covered.add(h);
    amount+=levels[best];
  }
  return used.length>=2&&covered.size/total>=.70&&amount>=.72?used.sort((a,b)=>a-b):null;
}
function recall(memories,query){
  if(!memories.length)return [];
  const cues=new Set(query);
  const hits=memories.map(m=>m.cues.filter(token=>cues.has(token)));
  const resonance=hits.map(m=>(.65*(m.length/cues.size)+.35*Math.min(1,m.length/2))*(.7+.3*.90));
  const seen=new Set(),out=[];
  let level=memories.map(()=>0);
  const route=memories.map((_,i)=>i);
  // A separate lake per part. Consecutive memories in the same phrase
  // have a bidirectional link. No state crosses examination questions.
  for(let tick=1;tick<=3;tick++){
    level=level.map((b,i)=>{
      let spread=0;
      if(i&&memories[i-1].phrase===memories[i].phrase)spread+=.35*level[i-1];
      if(i+1<level.length&&memories[i+1].phrase===memories[i].phrase)spread+=.35*level[i+1];
      return Math.min(1.5,.85*b+.55*resonance[i]+.28*spread);
    });
    const group=choose(memories,hits,level);
    if(group&&!seen.has(group.join('+'))){
      seen.add(group.join('+'));
      for(const id of group)level[id]*=.15;
      out.push({ids:group,tick});
    }
    for(const id of route.slice().sort((i,j)=>level[j]-level[i])){
      if(level[id]>=.72&&!seen.has(id)){
        out.push({ids:[id],tick});seen.add(id);level[id]*=.15;
      }
      if(out.length>=5)return out;
    }
  }
  return out;
}
(G.OpenJam??={}).recall=recall;
})(globalThis);
