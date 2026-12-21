/* Score / Chorale harmonization. Each (work, phrase, assignment) owns an
   independent draft. A reference is a read-only view, never an edit. */
(function(G){
'use strict';
const J=G.OpenJam,H=J.harmony,C=J.chorale,$=id=>document.getElementById(id);
const txt=(id,t)=>{$(id).textContent=t};
const press=(id,on)=>$(id).setAttribute('aria-pressed',String(on));
const copy=o=>JSON.parse(JSON.stringify(o));
const person=k=>H.names[H.parts.indexOf(k)];
function add(parent,tag,label,click){
  const e=document.createElement(tag);
  e.textContent=label;
  if(click)e.onclick=click;
  parent.append(e);return e;
}
// Each prompt points at something audible in this phrase.
const prompts={
  269:[
    'The bass jumps an octave while the soprano repeats G. Can an inner voice stay still? Listen to the pickup and the downbeat together.',
    'The bass walks up from F♯. Give a voice above it a reason to move the other way. Save a draft to compare with phrase 6.',
    'The opening B returns. Keep it audible while the lower parts change. Try a different route to the closing D.',
    'Where does the sound turn toward C? Look for a note that changes the color of G major. Try resolving it down by step.',
    'Let the long notes in the soprano breathe. Listen for quicker notes in the bass near the end. What does a single pitch per beat leave out?',
    'This is the same melody as phrase 2. Can you find a second path to G? Compare both of Bach’s settings below.'
  ],
  347:[
    'A sounds four times at the top. How much can the harmony travel while one pitch stays in place?',
    'A high bass narrows the room for the tenor. Listen to those two parts alone in turn before you move the whole chord.',
    'Follow the soprano down from E. Is there a voice you can move in the other direction?',
    'How does A♯ lean into B? Decide which other voice should stand still through the close in B minor.',
    'The outer voices spread apart. Can an inner line bridge that distance without leaping? Listen closely to the approach to E.',
    'Listen for the change from quicker movement into the held A major chord. Try singing a slower inner voice through the approach.'
  ],
  bass:[
    'Count intervals from the bass. A 6 asks for a third and sixth. Over the last two Gs, try moving the fourth and sixth down to the third and fifth.',
    'Count from the bass in D minor. The sharp raises the third above A. Listen to it move up by a semitone at the final D.'
  ]
};
function bindChoir(desk){
  const drafts=new Map();
  const spot=G.location.hash;
  let q,d,beat=0,part='A',left=0,playing=-1,shown=false,compared=false,checked=false;
  const special=['twins','full','detail','variants'];
  let performance=null,pending=null,ticket=0,loop=false,breath=true;
  const current=()=>d.work.answer;
  const selection=()=>compared?q.reference:current();
  const active=()=>desk.active()?.mode==='choir';
  function stop(){if(active())desk.finish()}
  const say=t=>txt('chNotice',t);
  const name=n=>J.stave.spelling(q,n);
  const token=l=>[l.work,l.phrase,l.open].join('/');
  function invalidate(){
    ++ticket;pending=null;$('chImport').hidden=true;
  }
  function open(l,session){
    stop();invalidate();
    q=l;left=beat=0;part=q.open[0];checked=compared=false;
    const k=token(q);
    if(session||!drafts.has(k))drafts.set(k,{work:session||C.state(q),undo:[]});
    d=drafts.get(k);
    $('chWork').value=q.work;
    $('chOpen').value=q.work==='bass'?'AT':q.open;
    $('chTasks').hidden=q.work==='bass';
    const bass=q.work==='bass',f=$('chPhrase');
    f.replaceChildren();
    txt('chNumber',bass?'Exercise':'Phrase');
    for(let i=0;i<(bass?2:6);i++){
      const caption=bass?C.basses[i].title:'Phrase '+(i+1)+' of 6';
      f.add(new Option(caption,String(i)));
    }
    f.value=String(q.phrase);
    $('chSolo').value='all';
    $('chFull').hidden=bass;
    txt('chTitle',q.title);
    const words=C.labels(q);
    txt('chCaption',(bass?'Open Jam':'J. S. Bach')+'  /  '+q.edition+'  ·  '+words.key+'  ·  '+q.task.meter+'/4');
    const list=a=>a.map((k,i)=>(i===0?'':i===a.length-1?' and ':', ')+person(k).toLowerCase()).join('');
    const given=list(H.parts.filter(k=>!q.open.includes(k)));
    txt('chBrief',(bass?'Realize the figures above the bass.':'Keep the '+given+'. Write the '+list([...q.open])+'.')+
      ' Land on '+words.close+(q.task.cadence.approach==='dominant'?' via its dominant.':'.'));
    txt('chNextPhrase',bass?'Other bass':'Next phrase');
    txt('chBach',bass?'Example':'Hear Bach');
    txt('chLesson',prompts[q.work][q.phrase]);
    txt('chListenHint','Fermata extends the last beat by 60%. Loop repeats a phrase or a pair of beats.'+
      (bass?'':' Whole chorale plays all six phrases once, with all four voices and no repeat.'));
    txt('chSaveHint','');
    $('chToClass').hidden=bass||!['A','T','AT'].includes(q.open);
    register();paint();
    say(session?'Draft opened. Suggestions keep their stars.':'Tap an open voice and write a note, or let Open Jam fill the gaps.');
  }
  function choose(){
    const id=$('chWork').value;
    open(C.lesson(id,id===q.work?+$('chPhrase').value:0,id==='bass'?'SAT':$('chOpen').value));
  }
  function settings(on){
    $('chSettings').hidden=!on;
    $('chChoose').setAttribute('aria-expanded',String(on));
    txt('chChoose',on?'Close':'Change exercise');
  }
  function register(){
    const n=current()[part][beat]??{S:72,A:60,T:48,B:48}[part];
    $('chOctave').value=String(J.clip(Math.floor(n/12)*12,36,72));
  }
  function options(){
    return {bpm:+$('chTempo').value,listen:$('chSolo').value,colour:$('chTone').value,breath};
  }
  function show(){
    if(!shown){
      shown=true;
      const w=spot==='#figures'?'bass':spot==='#bwv347'?'347':'269';
      open(spot==='#same-tune'?C.lesson('269',1,'ATB'):C.lesson(w,0,w==='bass'?'SAT':'AT'));
    }else paint();
  }
  function draw(){
    const l=performance?.q||q,voices=performance?.voices||selection();
    const labels=performance?.labels||H.review(l.task,voices).chords;
    const view=J.stave.drawStaff($('chStaff'),l,voices,{playing,selected:beat,left,labels},select);
    left=view.left;
    const i=playing<0?beat:playing;
    txt('chTime',(l.work==='bass'?'Four beats':'Phrase '+(1+l.phrase)+' / 6')+'  ·  '+(i+1)+' / '+l.size);
    txt('chPlace',C.atBeat(l,i)+(i===l.size-1?' · Fermata':'')+(l.task.figures?' · '+l.task.figures[i]:''));
    const caption=performance?.title||(compared?C.labels(q).reference:'Your draft');
    txt('chReading',caption+' · beat outline');
    $('chPrev').disabled=i===0;$('chNext').disabled=i===l.size-1;
    if(compared)renderParts();
  }
  function keys(){
    const n=current()[part][beat],oct=+$('chOctave').value;
    const key=J.stave.signature(q);
    for(let j=0;j<7;j++){
      const b=$('chKeys').children[j],a='CDEFGAB'[j];
      const pitch=oct+[0,2,4,5,7,9,11][j]+(key.includes(a)?(a==='B'?-1:1):0);
      b.dataset.pitch=String(pitch);b.textContent=name(pitch);
      b.setAttribute('aria-label','Write '+name(pitch)+' for '+person(part));
      b.setAttribute('aria-pressed',String(n===pitch));
    }
    $('chFlat').disabled=n===null||n===24;
    $('chSharp').disabled=n===null||n===96;
    $('chErase').disabled=n===null;
  }
  function renderParts(){
    const now=compared&&performance,at=now?playing:beat;
    const a=now?performance.voices:selection(),marks=d.work.assisted;
    for(const [i,k] of H.parts.entries()){
      const b=$('chParts').children[i],editable=q.open.includes(k)&&!compared;
      b.disabled=!editable;
      b.setAttribute('aria-pressed',String(editable&&k===part));
      const pitch=a[k][at],star=editable&&marks[k][at];
      const sub=now?'Playing':!editable?'Given':star?'Suggested':pitch===null?'Open':'Written';
      b.children[1].textContent=pitch===null?'· · ·':name(pitch)+(star?' *':'');
      b.setAttribute('aria-label',person(k)+' '+name(pitch)+', '+sub);
      b.children[2].textContent=sub;
    }
    $('chPencil').hidden=compared;
    txt('chWriteTitle',now?performance.title:compared?q.work==='bass'?'Example':'Bach’s parts':person(part)+' · '+(beat+1));
    if(!compared)keys();
    $('chUndo').disabled=!d.undo.length;
    const n=H.review(q.task,current()).missing;
    $('chClear').disabled=n===q.size*q.open.length;
    $('chFill').disabled=!n;
    $('chHint').disabled=current()[part][beat]!==null;
  }
  function differences(){
    return Array.from({length:q.size},(_,i)=>i).filter(i=>[...q.open].some(k=>current()[k][i]!==null&&current()[k][i]!==q.reference[k][i]));
  }
  function comparison(){
    $('chCompare').hidden=!compared;
    const box=$('chCompareNotes');box.replaceChildren();
    if(!compared)return;
    const left=H.review(q.task,current()).missing;
    $('chFind').hidden=!differences().length;
    $('chPair').hidden=left===q.open.length*q.size;
    if(left)txt('chMatch',left===1?'One place remains open in your draft.':left+' places remain open in your draft.');
    else{
      const result=H.compare(q.task,current(),q.reference),ratio=v=>v.matches+'/'+v.total;
      txt('chMatch','Same pitches in the open parts · '+ratio(result.pitch)+'. Same pitch classes in the chords · '+
        ratio(result.chord)+'.'+(result.bass.total?' Same bass · '+ratio(result.bass)+'.':' Bass supplied.')+' None of these change your grade.');
    }
    add(box,'h3','At this beat');
    for(const k of q.open){
      const mine=current()[k][beat],other=q.reference[k][beat];
      add(box,'p',person(k)+' · '+(mine===null?'open':name(mine))+' → '+name(other));
    }
    if(q.work==='269'&&q.phrase===3)add(box,'p','Bar 1, beat 2 · Mutopia has A3 in the tenor. Other editions have B3. Compare both under Practice & listen.');
    add(box,'p','The outline samples the beat. Listen for movement between the notes.');
  }
  function explain(){
    $('chFeedback').hidden=!checked;
    $('chLesson').hidden=checked;
    if(!checked)return;
    const r=H.review(q.task,current());
    const points=$('chPoints'),flags=$('chFlags');points.replaceChildren();flags.replaceChildren();
    txt('chGrade',r.missing?r.missing+(r.missing===1?' note':' notes')+' still open. No grade yet.':r.score+' / 100 · '+(r.pass?'Classroom check met':'Try another connection'));
    if(!r.missing){
      for(const [k,value] of Object.entries(H.weights)){
        const label={line:'Melody',spacing:'Spacing',resolution:'Resolution',harmony:'Harmony',independence:'Independence',cadence:'Cadence'}[k];
        const item=add(points,'div','');add(item,'span',label);add(item,'b',(value-r.loss[k])+' / '+value);
      }
    }
    if(!r.issues.some(v=>!v.fixed)){
      add(flags,'p',r.missing?'No issue in the notes checked so far. Finish the empty places to hear how the chords move.':
        'This draft clears these checks. Sing the tenor alone. Does each note lead somewhere?');
    }
    for(const v of r.issues.sort((a,b)=>a.fixed-b.fixed||b.points-a.points||a.column-b.column)){
      const li=add(flags,'div','');
      const where=C.atBeat(q,v.column);
      const b=add(li,'button','Hear '+where+' · '+v.voices.join(' / '),()=>{
        select(v.column);if(!v.fixed)pick(v.voices.find(k=>q.open.includes(k))||part);
        $('chStaff').scrollIntoView({block:'center'});
        play('draft',v.from,v.column+1,true);
      });
      b.className='link';
      add(li,'p',(v.fixed?'Supplied · no deduction. ':'')+v.message);
    }
    add(flags,'p','Checks use the beat outline. A deliberate suspension can sound right even when flagged.');
  }
  function paint(){draw();renderParts();comparison();explain()}
  function select(i){
    const playingLesson=performance?.q;
    stop();
    if(playingLesson&&token(playingLesson)!==token(q)){open(playingLesson);compared=true}
    if(i<0||i>=q.size)return;
    beat=i;register();paint();
    if(!compared)say(person(part)+' · '+C.atBeat(q,i)+'. Choose a pitch or listen to the chord.');
    else say('Use Hear both here to compare the same few beats.');
  }
  function pick(k){
    if(compared||!q.open.includes(k))return;
    stop();part=k;register();renderParts();
    const range=H.limits[H.parts.indexOf(k)];
    say(person(k)+' · Aim for '+name(range[0])+' to '+name(range[1])+'.');
  }
  function startEdit(){
    stop();checked=compared=false;
    d.undo.push({work:copy(d.work),beat,part});if(d.undo.length>64)d.undo.shift();
  }
  function advance(){
    const n=q.size,at=q.open.indexOf(part)*n+beat;
    for(let j=1;j<=n*q.open.length;j++){
      const next=(at+j)%(n*q.open.length),k=q.open[Math.floor(next/n)];
      if(current()[k][next%n]===null){
        beat=next%n;
        if(part!==k){part=k;register()}
        return;
      }
    }
  }
  function enter(n,move=true){
    if(compared)return;
    const i=beat,k=part;
    startEdit();current()[k][i]=n;d.work.assisted[k][i]=false;
    if(move&&$('chAdvance').checked)advance();
    else register();
    paint();say(n===null?'Note erased.':person(k)+' · '+name(n)+' written. Undo restores the previous note.');
    if(n!==null)play('draft',i,i+1,true);
  }
  function suggest(all){
    if(compared||!all&&current()[part][beat]!==null)return;
    const proposed=H.harmonize({...q.task,voices:current()});
    startEdit();
    for(const k of q.open)for(let i=0;i<q.size;i++){
      if(current()[k][i]===null&&(all||k===part&&i===beat)){
        current()[k][i]=proposed[k][i];d.work.assisted[k][i]=true;
      }
    }
    register();paint();
    if(all)say('Stars mark suggested notes. Your notes stayed in place. Check the draft or play it now.');
    else{
      const n=proposed[part][beat],prev=proposed[part][beat-1],chord=H.review(q.task,proposed).chords[beat];
      const move=beat===0?'':prev===n?' It holds the previous pitch.':
        ' It moves '+(n>prev?'up':'down')+' '+(Math.abs(n-prev)<=2?'by step.':'by a leap.');
      say('One possible line uses '+name(n)+(chord?' over '+chord:' here')+'.'+move+
        ' Only this note was added.');
    }
    if(!all)play('draft',beat,beat+1,true);
  }
  function playLabel(what){
    $('chPlay').querySelector('span').textContent=what==='draft'?'Stop':'Play draft';
    $('chPlay').querySelector('use').setAttribute('href',what==='draft'?'#stop':'#play');
    txt('chGiven',what==='given'?'Stop':'Hear given');
    txt('chBach',(what==='source'||special.includes(what))?'Stop':q.work==='bass'?'Example':'Hear Bach');
    txt('chFull',what==='full'?'Stop':'Whole chorale');
    txt('chLink',what==='link'?'Stop':'Hear two beats');
    txt('chVariant',what==='variants'?'Stop':'Hear A3, then B3');
    txt('chDetail',what==='detail'?'Stop':'Hear the missing F♯');
    txt('chDouble',what==='twins'?'Stop':'Hear 2 and 6');
    txt('chPair',what==='pair'?'Stop':'Hear both here');
  }
  function clearPlayback(reason){
    performance=null;playing=-1;playLabel('');draw();
    if(reason)say(reason);
    else if(compared)say('The reference is read-only. Return to your draft to make a change.');
  }
  async function play(read,from=0,to=q.size,short=false,kind=read){
    if(active()&&desk.active().button===kind&&!short){stop();return}
    stop();
    const full=kind==='full',opts={...options(),from,to,read};
    if(short){opts.listen='all';opts.breath=false}
    const title=full?'Whole chorale':read==='source'?C.labels(q).reference:read==='given'?'Given parts':'Your draft';
    const song=full?C.full(q.work,opts):
      kind==='twins'?C.twins(opts):
      kind==='detail'?C.octaves(opts):
      kind==='variants'?C.variants(opts):
      kind==='pair'?C.pair(q,current(),beat,opts):C.reading(q,current(),opts);
    if(!short){
      compared=read==='source';paint();
      if(compared)say(kind==='variants'?'Listen to the tenor · A3 first, then B3.':kind==='detail'?'Soprano and tenor · beat outline first, then all the notes.':kind==='twins'?'Bach’s two settings · phrase 2, then phrase 6.':kind==='pair'?'Your draft first, then '+C.labels(q).reference+'.':
        'Reference only. Your draft stays as you left it.');
      else say(read==='given'?'Hear given leaves space for you to sing or play the missing parts.':'Stars mark suggestions. Choose a beat to hear a single chord.');
    }
    if(!song.events.length){say('That part has no notes here. Choose another voice in Practice & listen.');return}
    const repeats=loop&&!short&&!special.includes(kind)&&kind!=='pair';
    let s;
    try{
      s=desk.create('choir');s.button=short?'preview':kind;
      if(!short)playLabel(kind);
      await s.resume;
      if(desk.active()!==s)return;
      s.ready=true;
      const start=s.ctx.currentTime+.09;
      let cycle=0,j=0,lastMark=-1;
      function tick(){
        if(desk.active()!==s)return;
        const now=s.ctx.currentTime,dt=now-start,end=now+.12;
        if(dt>=song.length&&!repeats){desk.finish();return}
        if(dt>(cycle+1)*song.length+.25){desk.finish('Playback paused. Play again to resume.');return}
        while(cycle<=Math.floor((end-start)/song.length)){
          const origin=start+cycle*song.length;
          while(j<song.events.length&&origin+song.events[j].time<=end){
            const e=song.events[j++];
            if(origin+e.time>now-.03)desk.sound(s,e,origin);
          }
          if(!repeats||j<song.events.length||origin+song.length>end)break;
          cycle++;j=0;
        }
        if(dt<0||short&&to===from+1)return;
        const local=dt%song.length,m=song.marks.findLast(v=>v.time<=local);
        if(!m||m.time===lastMark)return;
        lastMark=m.time;
        const hearing=m.read||read;
        if(!performance||m.phrase!==performance.q.phrase||hearing!==performance.hearing){
          const l=full||kind==='twins'?C.lesson(q.work,m.phrase,q.open):q;
          const voices=hearing==='variant'?song.variant:
            ['source','outline'].includes(hearing)?l.reference:hearing==='given'?l.task.voices:current();
          const titleHere=kind==='variants'?(hearing==='variant'?'Tenor B3':'Tenor A3'):
            hearing==='outline'?'On beats':kind==='twins'?'Bach':kind==='pair'&&hearing==='draft'?'Your draft':title;
          performance={q:l,voices,hearing,title:titleHere,labels:H.review(l.task,voices).chords};
        }
        playing=m.column;draw();
      }
      s.timer=G.setInterval(()=>{try{tick()}catch{desk.finish('Paused. Try playing the phrase again.')}},22);tick();
    }catch{
      if(s&&desk.active()===s)desk.finish();
      say('Audio unavailable. Try opening the app in a full browser.');
    }
  }
  function switchBack(){
    stop();compared=false;paint();
    say('Your draft is unchanged.');
  }
  $('chChoose').onclick=()=>settings($('chSettings').hidden);
  $('chDone').onclick=()=>settings(false);
  for(const k of ['chWork','chPhrase','chOpen'])$(k).onchange=choose;
  $('chNextPhrase').onclick=()=>{
    $('chPhrase').selectedIndex=(q.phrase+1)%$('chPhrase').options.length;choose();
  };
  $('chNext').onclick=()=>select((playing<0?beat:playing)+1);
  $('chPrev').onclick=()=>select((playing<0?beat:playing)-1);
  for(const k of H.parts){
    const b=add($('chParts'),'button','',()=>pick(k));
    add(b,'span',person(k));add(b,'b','');add(b,'small','');
  }
  $('chOctave').onchange=keys;
  for(let j=0;j<7;j++){
    const b=add($('chKeys'),'button','',()=>enter(+b.dataset.pitch));b.type='button';
  }
  $('chFlat').onclick=()=>enter(current()[part][beat]-1,false);
  $('chSharp').onclick=()=>enter(current()[part][beat]+1,false);
  $('chErase').onclick=()=>enter(null,false);
  $('chClear').onclick=()=>{
    if(!G.confirm('Clear the open parts of this draft? You can undo this.'))return;
    startEdit();d.work=C.state(q);beat=0;part=q.open[0];register();paint();say('Open parts cleared.');
  };
  $('chUndo').onclick=()=>{
    if(!d.undo.length)return;
    stop();const prev=d.undo.pop();beat=prev.beat;part=prev.part;d.work=prev.work;
    compared=checked=false;register();paint();say('Last change undone.');
  };
  $('chHint').onclick=()=>suggest(false);
  $('chFill').onclick=()=>suggest(true);
  $('chCheck').onclick=()=>{
    checked=true;explain();
    if($('chGrade').getBoundingClientRect().bottom>G.innerHeight)$('chFeedback').scrollIntoView({block:'center'});
  };
  $('chPlay').onclick=()=>play('draft');
  $('chGiven').onclick=()=>play('given');
  $('chBach').onclick=()=>active()&&special.includes(desk.active().button)?stop():play('source');
  $('chReturn').onclick=switchBack;
  $('chPair').onclick=()=>play('source',0,q.size,false,'pair');
  $('chFind').onclick=()=>{
    const indexes=differences();
    if(!indexes.length)return;
    select(indexes.find(i=>i>beat)??indexes[0]);
    $('chPaper').scrollIntoView({block:'center'});
  };
  function sameTune(phrase,both=false){
    if(active()&&desk.active().button==='twins'&&both){stop();return}
    open(C.lesson('269',phrase,'ATB'));settings(false);
    if(both)play('source',0,q.size,false,'twins');
    $('chPaper').scrollIntoView({block:'center'});
  }
  function closeListen(kind,l,i){
    if(active()&&desk.active().button===kind){stop();return}
    open(l);settings(false);select(i);
    play('source',0,q.size,false,kind);
    $('chPaper').scrollIntoView({block:'center'});
  }
  $('chDetail').onclick=()=>closeListen('detail',C.lesson('347',5),7);
  $('chVariant').onclick=()=>closeListen('variants',C.lesson('269',3,'T'),2);
  $('chFirst').onclick=()=>sameTune(1);
  $('chLast').onclick=()=>sameTune(5);
  $('chDouble').onclick=()=>sameTune(1,true);
  $('chFull').onclick=()=>play('source',0,q.size,false,'full');
  $('chHear').onclick=()=>play(compared?'source':'draft',beat,beat+1,true);
  $('chLink').onclick=()=>play(compared?'source':'draft',Math.max(0,beat-1),Math.max(2,beat+1),false,'link');
  $('chTempo').oninput=()=>{stop();txt('chRate',$('chTempo').value+' BPM')};
  $('chTone').onchange=$('chSolo').onchange=stop;
  $('chLoop').onclick=()=>{stop();loop=!loop;press('chLoop',loop)};
  $('chBreath').onclick=()=>{stop();breath=!breath;press('chBreath',breath)};
  const report=t=>txt('chSaveHint',t);
  $('chSaveFile').onclick=()=>{
    desk.save(C.pack(q,d.work),'application/json','Open-Jam-chorale.json');
    report('Draft prepared. Check your downloads before leaving.');
  };
  $('chLoadFile').onclick=()=>$('chFile').click();
  $('chFile').onchange=async()=>{
    const f=$('chFile').files[0];$('chFile').value='';
    invalidate();const request=ticket;
    if(!f)return;
    try{
      if(!f.size||f.size>8192)throw Error();
      const data=await f.text();if(ticket!==request)return;
      pending=C.unpack(data);
      const {q:l,s}=pending;
      const gap=H.review(l.task,s.answer).missing;
      txt('chPreview',l.title+' · '+(l.phrase+1)+' · '+l.open+' · '+gap+' notes open. Open this copy?');
      $('chImport').hidden=false;report('');
    }catch{if(ticket===request)report('Choose an Open Jam chorale draft up to 8 KB. Your work is unchanged.')}
  };
  $('chIgnore').onclick=()=>{invalidate();report('Copy declined.')};
  $('chAccept').onclick=()=>{
    if(!pending)return;
    const {q:l,s}=pending;
    const old=drafts.get(token(l));
    if(old&&C.pack(l,old.work)!==C.pack(l,C.state(l))&&!G.confirm('Replace your draft for this exercise? Save it to a file first if needed.'))return;
    open(l,s);$('choir').scrollIntoView({block:'start'});
  };
  $('chMidi').onclick=()=>{
    const song=C.reading(q,current(),{...options(),colour:'quartet',listen:'all'});
    desk.save(C.midi(song),'audio/midi','Open-Jam-chorale.mid');
    report('Keyboard quartet MIDI prepared. A pickup follows leading rests so the downbeat lands on the bar line.');
  };
  $('chWav').onclick=()=>{
    stop();const song=C.reading(q,current(),{...options(),listen:'all'});
    desk.save(J.phraseWav(song),'audio/wav','Open-Jam-chorale.wav');
    report('One pass of your draft prepared as mono WAV.');
  };
  $('chSend').onclick=()=>{
    stop();desk.workshop.receive(C.phrase(q,current(),options().bpm),q.edition+' · Study '+(q.phrase+1),
      'Your draft is the partner part. Add a new line or loop it. The chorale desk keeps your original.');
  };
  if(G.ResizeObserver)new G.ResizeObserver(()=>{if(shown&&!$('choir').hidden)draw()}).observe($('chStaff'));
  // A single draft per exercise across the class and the chorale desk.
  // Borrowing marks only the chosen cells. Every borrow has one undo.
  function draft(l){
    const k=token(l);
    if(!drafts.has(k))drafts.set(k,{work:C.state(l),undo:[]});
    return drafts.get(k);
  }
  function borrow(l,answer,column=null){
    const n=H.check(l.task,answer);
    if(column!==null&&(!Number.isInteger(column)||column<0||column>=n))throw Error('Select a beat.');
    const record=draft(l),cells=[];
    for(let i=0;i<n;i++)for(const k of l.open){
      if((column===null||column===i)&&answer[k][i]!==null&&answer[k][i]!==record.work.answer[k][i])cells.push([k,i]);
    }
    if(!cells.length)return true;
    if(cells.some(([k,i])=>record.work.answer[k][i]!==null&&!record.work.assisted[k][i])&&
      !G.confirm('Replace notes you wrote? Undo is available at the chorale desk.'))return false;
    record.undo.push({work:copy(record.work),beat:column??0,part:l.open[0]});
    if(record.undo.length>64)record.undo.shift();
    for(const [k,i] of cells){
      record.work.answer[k][i]=answer[k][i];
      record.work.assisted[k][i]=true;
    }
    return true;
  }
  function write(l,i){
    shown=true;settings(false);open(l);select(i);
    say('Write or revise your line. Use Return to class to compare or teach it.');
  }
  $('chToClass').onclick=()=>desk.study(q,beat);
  return {show,clearPlayback,draft:l=>copy(draft(l).work),borrow,write};
}
J.bindChoir=bindChoir;
})(globalThis);
