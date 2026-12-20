/* A collaborative score carries the contributions, never the right to operate
   a player. Same file for a human, a model or one part of a larger ensemble. */
(function(G){
'use strict';
const J=G.OpenJam,roles=['upper','lower'],format='melopoetics-score-1';
function valid(b){if(!b)throw new Error('Use an Open Jam score with one or two signed-off parts.')}
function record(o,keys){valid(o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>keys.includes(k)))}
function parseScore(text){
  valid(typeof text==='string'&&text.length<=4096);
  const q=JSON.parse(text);
  record(q,['format','scene','parts']);
  valid(q.format===format&&J.scenes.some(a=>a.key===q.scene));
  record(q.parts,roles);
  const parts={};
  for(const role of roles){
    if(!Object.hasOwn(q.parts,role))continue;
    const v=q.parts[role];record(v,['lines','gesture']);
    valid(['rise','fall','hold','turn'].includes(v.gesture));
    valid(Array.isArray(v.lines)&&v.lines.length===2);
    for(const l of v.lines){
      valid(typeof l==='string'&&l.length<=105&&l.trim().length>0&&l.trim()===l&&
        !/[\x00-\x1f\x7f-\x9f\u2028-\u202e\u2066-\u2069]/u.test(l)&&l.split(/\s+/u).length<=(role==='upper'?10:20))
    }
    parts[role]={lines:v.lines.slice(),gesture:v.gesture};
  }
  valid(Object.keys(parts).length>0);
  return {format,scene:q.scene,parts}
}
function shareScore(scene,choice,poet){
  valid(roles.includes(choice)||choice==='both');
  const parts={};
  for(const role of roles)if(choice==='both'||role===choice){
    const {lines,gesture}=poet(role);
    parts[role]={lines,gesture}
  }
  return JSON.stringify(parseScore(JSON.stringify({format,scene,parts})),null,2)+'\n'
}
Object.assign(J,{shareScore,parseScore});
})(globalThis);
