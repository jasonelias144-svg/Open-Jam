/* A responsive grand staff for the harmonic reduction. Equal quarter
   columns are an explicit exercise grid, not an engraved full edition. */
(function(G){
'use strict';
const J=G.OpenJam,H=J.harmony;
function svg(parent,tag,props={},word){
  const e=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [name,value] of Object.entries(props))e.setAttribute(name,value);
  if(word!==undefined)e.textContent=word;
  parent.append(e);return e;
}
const ink='currentColor';
function path(parent,d,width=1){
  return svg(parent,'path',{d,stroke:ink,fill:'none','stroke-width':width,'stroke-linecap':'round','stroke-linejoin':'round'});
}
function oval(parent,x,y,rx,ry,fill=ink){
  return svg(parent,'ellipse',{cx:x,cy:y,rx,ry,fill});
}
function text(parent,x,y,word,size){
  return svg(parent,'text',{x,y,'text-anchor':'middle','font-size':size,fill:ink},word);
}
// B4 and D3 occupy the two middle lines.
const bases=[55,137];
// Place the *written* letter on the staff. D minor needs B-flat and
// C-sharp on the same page. A single flat/sharp switch would misplace one.
function coordinate(q,n,staff){
  const degree=Math.floor(n/12)*7+'CDEFGAB'.indexOf(spelling(q,n)[0]);
  const middle=staff?4*7+1:5*7+6;
  return bases[staff]+(middle-degree)*5;
}
function sign(parent,x,y,symbol){
  const g=svg(parent,'g',{transform:'translate('+x+' '+y+')'});
  if(symbol==='♯'){
    path(g,'M-2 -9v20 M2 -11v20',1.1);path(g,'M-4 -2l8 -3 M-4 5l8 -3',2.5);
  }else if(symbol==='♭'){
    path(g,'M-2 -13V5 Q6 0 3 -3 Q1 -5 -2 -1',1.4);
  }else{
    path(g,'M-2 -10V5 L2 3 M2 10V-5 L-2 -3',1.35);
  }
}
function clefs(g){
  // Treble curl through the G line and two bass dots around the F line.
  const top=svg(g,'g',{transform:'translate(23 65)'});
  path(top,'M-1 4 C-10 -4 0 -14 6 -7 C17 5 0 14 -9 5 C-20 -7 11 -24 3 -45 C-8 -36 2 -7 4 15 C6 27 -7 26 -6 19',1.9);
  path(top,'M-10 2 C-17 -12 8 -18 4 -39 M-4 0 C-7 -10 7 -13 8 -2',3);
  oval(top,-5,19,3.1,3);
  const low=svg(g,'g',{transform:'translate(21 127)'});
  oval(low,-6,0,3.8,3.6);oval(low,12,-4.7,1.7,1.7);oval(low,12,4.7,1.7,1.7);
  path(low,'M-9 0 C-8 -13 11 -13 6 3 C4 10 -3 16 -10 20',1.6);
  path(low,'M1 -8 C11 -6 7 9 -3 15',2.8);
}
function signature(q){
  return q.work==='347'?['F','C','G']:q.work==='269'?['F']:q.phrase===1?['B']:[];
}
function spelling(q,n){
  if(n===null)return '—';
  const names=q.work==='bass'&&q.phrase===1?'C C♯ D E♭ E F F♯ G G♯ A B♭ B'.split(' '):H.spell;
  return names[n%12]+(Math.floor(n/12)-1);
}
function drawStaff(node,q,voices,view,choose){
  const {task:t,size}=q;
  const width=Math.max(276,Math.round(node.clientWidth||700));
  const key=signature(q),flat=key[0]==='B',meter=t.meter;
  const start=65+key.length*10,capacity=Math.max(3,Math.floor((width-start-5)/49));
  const count=Math.min(size,capacity);
  let lo=Math.max(0,Math.min(view.left,size-count));
  const cursor=view.playing>=0?view.playing:view.selected;
  if(cursor<lo||cursor>=lo+count)lo=Math.min(size-count,Math.max(0,cursor-Math.floor(count/2)));
  const pitch=(width-start-5)/count;
  const focus=node.contains(document.activeElement);
  node.replaceChildren();
  const g=svg(node,'svg',{viewBox:'0 0 '+width+' 222','aria-hidden':'true',preserveAspectRatio:'none'});
  const margin=svg(g,'g');
  for(const y of bases){
    for(let a=-2;a<=2;a++)path(margin,'M5 '+(y+a*10)+' H'+(width-4),.85);
  }
  path(margin,'M5 35 V157');clefs(margin);
  for(let j=0;j<key.length;j++){
    sign(g,44+j*10,flat?55:[35,50,30][j],flat?'♭':'♯');
    sign(g,44+j*10,flat?147:[127,142,122][j],flat?'♭':'♯');
  }
  for(const y of bases){
    text(g,start-12,y-1,meter,19).setAttribute('font-weight','bold');
    text(g,start-12,y+17,4,19).setAttribute('font-weight','bold');
  }
  const chords=H.rows(voices);
  const memory=new Map();
  for(let i=0;i<lo+count;i++){
    const edge=start+(i-lo)*pitch,x=edge+pitch/2;
    const bar=(i-t.pickup)%meter===0;
    if(bar||i===lo)memory.clear();
    const visible=i>=lo;
    if(!visible)continue;
    const isCurrent=i===cursor;
    const group=svg(g,'g',{'class':isCurrent?'chosen':''});
    if(isCurrent)svg(group,'rect',{x:edge+1,y:1,width:pitch-2,height:218,rx:5,fill:ink,opacity:view.playing>=0?.155:.068});
    if(bar&&i>lo)path(group,'M'+edge+' 35 V157',1);
    const last=i===size-1;
    if(last){
      path(group,'M'+(x-11)+' 20 Q'+x+' -3 '+(x+11)+' 20',1.9);oval(group,x,17,2.25,2.25);
    }else{
      text(group,x,17,i<t.pickup?'↑':(i+meter-t.pickup)%meter+1,12).setAttribute('class','chCount');
    }
    const row=chords[i];
    for(let v=0;v<4;v++){
      const n=row[v],staff=v>>1,up=v%2===0;
      if(n===null){
        const y=bases[staff]+(up?-12:12);
        const open=oval(group,x,y,5,3.7,'var(--paper)');
        open.setAttribute('stroke',ink);open.setAttribute('stroke-dasharray','2 1.8');
        open.setAttribute('opacity','.65');continue;
      }
      const y=coordinate(q,n,staff);
      const neighbor=row[v^1];
      const close=neighbor!==null&&Math.abs(coordinate(q,neighbor,staff)-y)<10;
      const cx=x+(close?(up?5:-5):0);
      for(let pos=bases[staff]-30;pos>=y;pos-=10)path(group,'M'+(cx-9)+' '+pos+'h18');
      for(let pos=bases[staff]+30;pos<=y;pos+=10)path(group,'M'+(cx-9)+' '+pos+'h18');
      const printed=spelling(q,n),letter=printed[0],mark=printed[1]==='♯'||printed[1]==='♭'?printed[1]:'♮';
      const written=staff+'-'+y;
      const natural=key.includes(letter)?flat?'♭':'♯':'♮';
      if(mark!==(memory.get(written)||natural))sign(group,cx-(close&&up?20:13),y,mark);
      memory.set(written,mark);
      const head=oval(group,cx,y,6,4.15);
      head.setAttribute('data-voice',H.parts[v]);
      head.setAttribute('transform','rotate(-19 '+cx+' '+y+')');
      if(last&&t.hold>=2){
        const inside=oval(group,cx,y,4.7,2.15,'var(--paper)');
        inside.setAttribute('transform','rotate(-28 '+cx+' '+y+')');
        if(t.hold===3)oval(group,cx+10,y-(y%10===5?4:0),1.4,1.4);
      }
      const stem=cx+(up?5.45:-5.45);
      // Shorten a stem near the edge before it touches a count or label.
      path(group,'M'+stem+' '+y+'v'+(up?-Math.min(24,Math.max(10,y-22)):Math.min(24,Math.max(10,189-y))),1.3);
    }
    const label=t.figures?.[i]||view.labels[i]||'·';
    const caption=text(group,x,207,label,Math.min(16,pitch/(label.length*.64)));
    caption.setAttribute('font-weight',isCurrent?'bold':'normal');
    const button=document.createElement('button');
    button.style.left=edge+'px';button.style.width=pitch+'px';
    button.setAttribute('aria-pressed',String(i===view.selected));
    button.setAttribute('aria-label',J.chorale.atBeat(q,i)+'. '+row.map((n,v)=>H.names[v]+' '+(n===null?'open':spelling(q,n))).join(', ')+(label!=='·'?', '+label:''));
    button.onclick=()=>choose(i);node.append(button);
    if(focus&&isCurrent)button.focus({preventScroll:true});
  }
  if(lo+count===size)path(g,'M'+(width-8)+' 35 V157 M'+(width-4)+' 35 V157',1.8);
  else path(g,'M'+(width-4)+' 35 V157');
  return {left:lo,count};
}
J.stave={drawStaff,spelling,signature};
})(globalThis);
