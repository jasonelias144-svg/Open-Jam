/* Between Two Beats, the guitar-only part from the Open Jam listening lab.
   Its attacks move by half a beat after stroke eight. Only the rendered mono
   samples go to the detector, just as if the player had picked a local file. */
(function(G){
'use strict';
const J=G.OpenJam;
function offbeatStudy(){
  const rows=[
    [50,57,62],[64],[65,57],[69],[46,53,62],[64],[67,58],[69],
    [43,50,58],[62],[65,58],[69],[45,52,61],[64],[67,57],[69],
    [50,57,65],[69],[72,62],[76],[45,52,73],[69],[64,55],[61],
    [50,52,57,62,65,69]
  ],events=[];
  rows.forEach((notes,i)=>{
    const t=.2125+.625*(i+(i<8?0:.5))+.002*Math.sin(1.77*i);
    const level=[.33,.23,.27,.244][i%4];
    notes.forEach((n,k)=>events.push(J.event('guitar',n,t+k*.007,i===24?2.24:(k||i%2?.51:.84),
      level*(k===0?1:.70),-.18+.115*k,'guest')));
  });
  return J.render(events,18);
}
Object.assign(J,{offbeatStudy});
})(globalThis);
