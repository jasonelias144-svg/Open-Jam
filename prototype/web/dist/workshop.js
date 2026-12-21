/* The score is independent of the transport. Changing a part always makes
   a new audition, never a second clock running over the first one. */
(function(G){
'use strict';
const J=G.OpenJam,$=id=>document.getElementById(id);
const txt=(id,t)=>{$(id).textContent=t};
const press=(id,b)=>$(id).setAttribute('aria-pressed',String(b));
const note=n=>n>0?J.names[n%12]+(Math.floor(n/12)-1):n===-1?'Tie':'Rest';
const localKey='open-jam:score:1';
function drawBar(button,b,i){
  const label=document.createElement('span');
  const name=J.chordName(b.chords[0]);
  label.textContent=String(i+1).padStart(2,'0')+(name&&!b.open?' · '+name:'');
  button.append(label);
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 154 82');svg.setAttribute('aria-hidden','true');
  function shape(type,attrs){
    const el=document.createElementNS(svg.namespaceURI,type);
    for(const k of Object.keys(attrs))el.setAttribute(k,attrs[k]);
    svg.append(el);
  }
  for(let y=20;y<=60;y+=10)shape('path',{d:'M1 '+y+'H153',stroke:'currentColor',opacity:.28});
  const meter=b.periods.length,answer=J.packLine(b);
  const back=b.open?[]:b.notes;
  function ink(e,line){
    const x=9+e.at*136/meter,y=J.clip(51-(e.n-48)*1.23,6,72);
    if(e.len>.42)shape('path',{d:'M'+x+' '+y+'h'+Math.min(e.len,meter-e.at)*136/meter,stroke:'currentColor','stroke-width':1.5});
    if(e.len<2)shape('path',{d:'M'+(x+3.7)+' '+y+'v'+(y<24?15:-15),stroke:'currentColor','stroke-width':1.2});
    shape('ellipse',{cx:x,cy:y,rx:4.2,ry:3.25,
      transform:'rotate(-20 '+x+' '+y+')',stroke:'currentColor','stroke-width':1.4,fill:line?'var(--paper)':'currentColor'});
  }
  back.forEach(e=>ink(e,false));answer.forEach(e=>ink(e,true));
  if(!back.length&&!answer.length)shape('rect',{x:67,y:30,width:20,height:5,fill:'currentColor'});
  button.append(svg);
  button.setAttribute('aria-label','Bar '+(i+1)+', '+meter+' beats. '+(name&&!b.open?name+'. ':'')+
    back.length+' partner notes. Your line, '+b.line.map(note).join(', '));
}
function bindWorkshop(desk){
  let paper=J.study(true),selected=7,beat=0,dirty=false,undo=[],pending=null,readId=0;
  let from=0,to=8,loop=false,readOnly=false;
  const natural=[0,2,4,5,7,9,11,12],bars=()=>paper.bars,bar=()=>bars()[selected];
  const busy=()=>desk.active()?.mode==='paper',stop=()=>{if(busy())desk.finish()};
  const safe=()=>!dirty||G.confirm('Replace the edits in Score? Save a copy first if you want to keep them.');
  const ready=()=>txt('pieceInfo',bars().length+' '+(bars().length===1?'bar':'bars')+' · '+
    Math.round(6e7/bar().periods[0])+' BPM · '+bar().periods.length+'/4');
  function resetImport(){
    pending=null;++readId;$('importBox').hidden=true;txt('scorePreview','');
  }
  function replace(q,title,help,edited=false){
    if(!safe())return false;
    stop();resetImport();
    paper=q;selected=bars().length-1;beat=0;dirty=edited;undo=[];
    readOnly=q.permission==='listen';
    $('editor').hidden=readOnly;$('fileLocal').disabled=$('writeFile').disabled=$('writeMidi').disabled=$('writeWave').disabled=readOnly;
    $('grant').disabled=readOnly;$('grant').value=q.permission;
    from=0;to=bars().length;loop=false;press('repeat',false);
    $('speed').value='100';$('transpose').value='0';$('hearPart').value='both';
    txt('pieceTitle',title);txt('pieceHelp',help);txt('fileHint','');paint();storage();return true;
  }
  function practice(){
    stop();
    txt('semitones',(+$('transpose').value>0?'+':'')+$('transpose').value+' st');
    txt('speedOut',$('speed').value+'% · '+Math.round(6e7/bars()[from].periods[0]*$('speed').value/100)+' BPM');
    for(const [i,b] of [...$('manuscript').children].entries())b.classList.toggle('omitted',i<from||i>=to);
    txt('barNow',from+1===to?'Bar '+to:'Bars '+(from+1)+'–'+to);
    txt('waveHint',readOnly?'The sender chose listening only.':'WAV saves one pass as mono audio, up to 90 seconds. Only the score is heard.');
  }
  function paint(){
    ready();
    const grid=$('manuscript');grid.replaceChildren();
    const first=$('fromBar'),last=$('toBar');first.replaceChildren();last.replaceChildren();
    bars().forEach((b,i)=>{
      const button=document.createElement('button');
      drawBar(button,b,i);button.setAttribute('aria-pressed',String(i===selected));
      button.onclick=()=>{pick(i);button.focus({preventScroll:true})};
      grid.append(button);
      first.add(new Option(i+1,i));last.add(new Option(i+1,i+1));
    });
    first.value=String(from);last.value=String(to);
    paintEditor();practice();
  }
  function pick(i){
    selected=i;beat=0;ready();
    [...$('manuscript').children].forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
    paintEditor();
  }
  function paintEditor(){
    if(readOnly)return;
    const b=bar();
    txt('whichBar','Bar '+(selected+1));
    $('stepBack').disabled=selected===0;$('stepAhead').disabled=selected===bars().length-1;
    $('backEdit').disabled=!undo.length;
    $('insertBar').disabled=$('doubleBar').disabled=bars().length===16;
    $('removeBar').disabled=bars().length===1;
    $('pen').value=b.voice;
    $('extend').disabled=beat===0||b.line[beat-1]===0;
    $('down').disabled=b.line[beat]<=48;$('up').disabled=b.line[beat]<=0||b.line[beat]>=84;
    press('space',b.open);txt('space',b.open?'Restore partner':'Rest partner here');
    const slots=$('lineBeats');slots.replaceChildren();
    slots.style.setProperty('--slots',b.line.length);
    b.line.forEach((v,i)=>{
      const el=document.createElement('button');
      el.textContent=note(v);
      el.setAttribute('aria-label','Beat '+(i+1)+', '+note(v));
      el.setAttribute('aria-pressed',String(i===beat));
      el.onclick=()=>{beat=i;paintEditor();slots.children[i].focus({preventScroll:true})};
      slots.append(el);
    });
    const oct=+$('oct').value;
    [...$('pitches').children].forEach((el,i)=>{
      el.textContent=note(oct+natural[i]);el.setAttribute('aria-label','Write '+el.textContent);
    });
  }
  function change(f,label){
    if(readOnly)return;
    stop();
    const snapshot={paper:JSON.stringify(paper),selected,beat,from,to,dirty};
    f();
    undo.push(snapshot);if(undo.length>25)undo.shift();
    dirty=true;txt('pieceHelp',label);txt('fileHint','');paint();
  }
  function enter(n,advance=true){
    change(()=>{
      const line=bar().line;line[beat]=n;
      if(!n)for(let i=beat+1;line[i]===-1;i++)line[i]=0;
      if(advance)beat=(beat+1)%line.length;
    },note(n)+' on beat '+(beat+1)+' of bar '+(selected+1)+'.');
    if(n>0&&!readOnly)audition(n);
  }
  async function audition(n){
    let s;
    try{
      s=desk.active()?.mode==='key'?desk.active():desk.create('key');
      G.clearTimeout(s.end);
      await s.resume;if(desk.active()!==s)return;
      s.ready=true;s.patch=paper.patch;
      desk.sound(s,J.event(bar().voice,n,s.ctx.currentTime+.012,.48,.38));
      s.end=G.setTimeout(()=>{if(desk.active()===s)desk.finish()},560);
    }catch{
      if(s&&desk.active()===s)desk.finish();
      txt('pieceHelp','Note added. Sound preview unavailable.');
    }
  }
  function insert(blank){
    if(bars().length===16)return;
    change(()=>{
      const b=JSON.parse(JSON.stringify(bar()));
      if(blank){b.line.fill(0);b.chords.fill(null);b.notes=[];b.open=false}
      bars().splice(++selected,0,b);beat=0;from=0;to=bars().length;
    },blank?'One more bar to write.':'A repeat, ready for a variation.');
  }
  function compile(){return J.compile(paper,from,to,+$('speed').value/100,+$('transpose').value,$('hearPart').value)}
  function clearPlayback(reason){
    $('playPage').querySelector('span').textContent='Play';
    $('playPage').querySelector('use').setAttribute('href','#play');
    txt('practicePlay','Play selection');
    for(const b of $('manuscript').children)b.classList.remove('sounding');
    if(reason)txt('pieceHelp',reason);
    practice();
  }
  async function play(){
    if(busy()){stop();return}
    let s;
    try{
      const song=compile();
      s=desk.create('paper');s.patch=song.patch;
      $('playPage').querySelector('span').textContent='Stop';
      $('playPage').querySelector('use').setAttribute('href','#stop');
      txt('practicePlay','Stop');
      await s.resume;if(desk.active()!==s)return;
      s.ready=true;
      const t0=s.ctx.currentTime+.075;
      let i=0,last=-1,cycle=0;
      txt('pieceHelp',song.events.length?'':'A written rest. The beat continues.');
      function tick(){
        if(desk.active()!==s)return;
        const now=s.ctx.currentTime,dt=now-t0;
        if(dt>=song.length&&!loop){desk.finish('End of selection.');return}
        if(dt>=(cycle+1)*song.length+.2){desk.finish('The clock paused. Play again to start together.');return}
        const end=now+.105;
        // Each cycle starts on the same audio timeline, rests included.
        while(cycle<=Math.floor((end-t0)/song.length)){
          const origin=t0+cycle*song.length;
          while(i<song.events.length&&origin+song.events[i].time<=end){
            const e=song.events[i++];if(origin+e.time>=now-.015)desk.sound(s,e,origin);
          }
          if(i<song.events.length||origin+song.length>end||!loop)break;
          cycle++;i=0;
        }
        if(dt<0)return;
        const offset=dt%song.length,mark=song.marks.filter(m=>m.time<=offset).at(-1);
        if(!mark||last===mark.time)return;
        last=mark.time;txt('barNow','Bar '+(mark.bar+1)+' · '+(mark.beat+1));
        [...$('manuscript').children].forEach((el,k)=>el.classList.toggle('sounding',k===mark.bar));
      }
      s.timer=G.setInterval(()=>{try{tick()}catch{desk.finish('Playback paused. Try a shorter selection.')}},17);tick();
    }catch{
      if(s&&desk.active()===s)desk.finish();
      txt('pieceHelp','Audio could not start. Try opening in a browser.');
    }
  }
  function storage(){
    try{const q=G.localStorage.getItem(localKey);
      $('reopen').disabled=$('dropLocal').disabled=!q;$('fileLocal').disabled=readOnly;
      if(q)J.readPhrase(q);
    }catch{
      $('fileLocal').disabled=true;$('reopen').disabled=true;
      txt('fileHint','Local save unavailable. Use a score file or clear a damaged saved score.');
    }
  }
  function fileAction(f){
    try{f()}catch{txt('fileHint','Could not use device storage. You can still use a score file.')}
  }
  $('fileLocal').onclick=()=>fileAction(()=>{
    if(readOnly||G.localStorage.getItem(localKey)&&!G.confirm('Replace the saved score on this device?'))return;
    G.localStorage.setItem(localKey,JSON.stringify(J.readPhrase(JSON.stringify(paper))));
    dirty=false;storage();txt('fileHint','Saved here. You can open it again from Choose a starting point.');
  });
  $('dropLocal').onclick=()=>fileAction(()=>{
    if(!G.confirm('Remove the saved score from this device? The open score will stay.'))return;
    G.localStorage.removeItem(localKey);storage();txt('fileHint','Saved score removed.');
  });
  $('reopen').onclick=()=>fileAction(()=>{
    replace(J.readPhrase(G.localStorage.getItem(localKey)),'Saved score','Recalled from this device.');
  });
  $('writeMidi').onclick=()=>{
    if(!readOnly)desk.save(J.phraseMidi(compile()),'audio/midi','Open-Jam-selection.mid');
  };
  $('writeWave').onclick=()=>{
    if(readOnly)return;
    if(desk.active())desk.finish();
    try{
      const song=compile();
      desk.save(J.phraseWav(song),'audio/wav','Open-Jam-selection.wav');
      txt('waveHint','WAV prepared · '+song.length.toFixed(1)+' seconds · mono at 24 kHz.');
    }catch(e){txt('waveHint',e.message)}
  };
  $('writeFile').onclick=()=>{
    if(readOnly)return;
    const data=J.invitation(paper,$('grant').value);
    desk.save(JSON.stringify(data)+'\n','application/json','Open-Jam-phrase.json');
    txt('fileHint','Score file prepared. Check that you saved it before leaving.');
  };
  $('readFile').onclick=()=>$('musicFile').click();
  $('musicFile').onchange=async()=>{
    const f=$('musicFile').files[0];$('musicFile').value='';
    resetImport();const ticket=readId;
    try{
      if(!f||!f.size||f.size>180000)throw Error();
      const text=await f.text();if(ticket!==readId)return;
      const q=J.readPhrase(text),n=J.compile(q).events.length;
      const listen=q.permission==='listen';
      pending=listen?q:J.answerCopy(q);
      txt('scorePreview',q.bars.length+(q.bars.length===1?' bar':' bars')+' · '+n+(n===1?' note':' notes')+' · '+Math.round(6e7/q.bars[0].periods[0])+
        ' BPM · '+(listen?'Listen only.':'You can add a new line in your copy.'));
      txt('acceptScore',listen?'Open for listening':'Open a copy');$('importBox').hidden=false;txt('fileHint','');
    }catch{if(ticket===readId)txt('fileHint','Choose an Open Jam phrase file up to 180 KB with valid music. Your score is unchanged.')}
  };
  $('acceptScore').onclick=()=>{
    if(!pending)return;
    const listen=pending.permission==='listen';
    if(replace(pending,listen?'Guest score':'Your reply',listen?'The sender invited you to listen.':'The incoming music is now the partner part. Write alongside it.')){
      $('pieceTitle').scrollIntoView({block:'start'});
    }
  };
  $('ignoreScore').onclick=()=>{resetImport();txt('fileHint','Invitation closed. Your score is unchanged.')};
  function invitation(answer){
    const q=J.readPhrase(JSON.stringify(J.invitationStudy.band));
    if(answer)q.bars.forEach((b,i)=>{
      b.line=J.invitationStudy.answer[i].slice();b.voice='harpsichord';
    });
    const cue=answer?'The harpsichord answers. Compare the third note in bars 1 and 3.':'The quartet gives you bar 3. Add a line, or listen for the silence.';
    if(!replace(q,'A Bar of Your Own',cue))return false;
    pick(2);return true;
  }
  $('tryInvitation').onclick=()=>{if(invitation(false))$('pieceTitle').scrollIntoView({block:'start'})};
  $('hearReply').onclick=()=>{
    if(invitation(true)){$('pieceTitle').scrollIntoView({block:'start'});play()}
  };
  $('sooner').onclick=()=>replace(J.study(true),'Room to Enter','B · Together in bar 4. The eighth bar is yours.');
  $('later').onclick=()=>replace(J.study(false),'Room to Enter','A · The second voice waits until bar 5.');
  $('empty').onclick=()=>replace(J.makePhrase([J.blankBar(desk.opt.feel,+$('startTempo').value)],desk.mix.patch),
    'New score','Choose your first note. Add bars as you go.');
  $('backEdit').onclick=()=>{
    if(!undo.length||readOnly)return;
    stop();const a=undo.pop();paper=JSON.parse(a.paper);
    ({selected,beat,from,to,dirty}=a);paint();txt('pieceHelp','Last edit undone.');
  };
  $('playPage').onclick=$('practicePlay').onclick=play;
  $('repeat').onclick=()=>{stop();loop=!loop;press('repeat',loop);txt('pieceHelp',loop?'Loop ready. Press Play to repeat the selected bars.':'Once through. Press Play when ready.')};
  $('speed').oninput=$('transpose').oninput=$('hearPart').onchange=practice;
  $('fromBar').onchange=()=>{from=+$('fromBar').value;to=Math.max(from+1,to);$('toBar').value=to;practice()};
  $('toBar').onchange=()=>{to=+$('toBar').value;from=Math.min(from,to-1);$('fromBar').value=from;practice()};
  $('fullSpan').onclick=()=>{
    from=0;to=bars().length;$('fromBar').value=from;$('toBar').value=to;
    $('speed').value=100;$('transpose').value=0;$('hearPart').value='both';practice();
  };
  $('stepBack').onclick=()=>pick(selected-1);$('stepAhead').onclick=()=>pick(selected+1);
  $('oct').onchange=paintEditor;
  for(const offset of natural){
    const el=document.createElement('button');el.onclick=()=>enter(+$('oct').value+offset);$('pitches').append(el);
  }
  $('rest').onclick=()=>enter(0);$('extend').onclick=()=>enter(-1);
  $('down').onclick=()=>enter(bar().line[beat]-1,false);$('up').onclick=()=>enter(bar().line[beat]+1,false);
  $('pen').onchange=()=>change(()=>bar().voice=$('pen').value,'Changed the voice in this bar.');
  $('space').onclick=()=>change(()=>bar().open=!bar().open,bar().open?'Partner restored.':'The partner rests here.');
  $('clearLine').onclick=()=>change(()=>bar().line.fill(0),'Your notes in this bar are cleared.');
  $('takeTimbre').onclick=()=>change(()=>{
    paper.patch={...desk.mix.patch};bar().voice='synth';
  },'This bar uses the synth. The new colour applies to all synth parts.');
  $('insertBar').onclick=()=>insert(true);$('doubleBar').onclick=()=>insert(false);
  $('removeBar').onclick=()=>change(()=>{
    bars().splice(selected,1);selected=Math.min(selected,bars().length-1);beat=from=0;to=bars().length;
  },'Bar removed.');
  paint();storage();txt('pieceHelp','B · The voices meet in bar 4. The eighth bar is yours.');
  return {clearPlayback,invitation,receive(q,title='From the band',help='The partner part is ready. Add a line or loop a passage.'){
    if(!replace(q,title,help,true))return;
    desk.go('page');$('page').scrollIntoView({block:'start'});
  }};
}
Object.assign(J,{bindWorkshop});
})(globalThis);
