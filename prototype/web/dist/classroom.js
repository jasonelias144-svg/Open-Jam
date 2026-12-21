/* Open Jam · The inner voices. A and B are blind to the listener by
   default. This is a local lesson. It is not a controlled listening trial. */
(function(G){
'use strict';
const J=G.OpenJam,{harmony:H,chorale:C,seminar:U,apprentice:L}=J;
const $=id=>document.getElementById('cl'+id);
const text=(id,word)=>{$(id).textContent=word};
const show=(id,on)=>{$(id).hidden=!on};
const press=(id,on)=>$(id).setAttribute('aria-pressed',String(on));
const names={glion:'Glion',net:'Network'},other={A:'B',B:'A'};
const seats=['A','B'],keys=['A','B','Mine','Bach'];
const partNames={A:'alto',T:'tenor',AT:'inner voices'};
function bindClassroom(desk){
  const cold=L.teach([]);
  const voice=G.location.hash==='#together'?'AT':'A';
  let q=C.lesson(G.location.hash==='#teach'?'269':'347',0,voice),beat=0,left=0;
  let plan=U.fresh(),model=null,order,readings,stats=null,revision=0;
  let visible=false,revealed=false,solo=false,selected='A',seat='A',frame=null;
  let fileRequest=0,proposal=null,decisions={};
  let trail=null,where=0,original=null;
  const custom=()=>plan.lines.some(Boolean);
  $('Trail').open=G.location.hash==='#one-note';
  $('Recital').open=G.location.hash==='#sing';
  let quiz=null,round=0,score=[],heard=false;
  let firstEntry=true;
  const active=()=>desk.active()?.mode==='classroom';
  const stop=()=>{if(active())desk.finish()};
  const say=words=>text('Remark',words);
  const pair=()=>q.open==='AT';
  const aName=k=>revealed?names[order[k]]:'Take '+k;
  const title=k=>other[k]?aName(k)+(revealed&&pair()?' · alto':''):
    ({Mine:'My draft',Bach:'Bach',Before:'Before practice',Given:'Given parts',Taught:'Teaching example',Local:'One chord',Example:'New alto',Edition:'Original alto',Earlier:'Original lesson'})[k];
  const pitches=(what,i)=>[...q.open].map(k=>readings[what][k][i]===null?'—':J.stave.spelling(q,readings[what][k][i])).join(' / ');
  const differences=()=>q.task.voices.S.map((_,i)=>i).filter(i=>
    [...q.open].some(k=>readings.A[k][i]!==readings.B[k][i]));
  function pick(l,i=0,reference=false){
    if(q.work!==l.work||q.phrase!==l.phrase||q.open!==l.open){
      seat=selected='A';revealed=false;solo=false;order=null;
    }else selected='Mine';
    if(reference){selected='Bach';solo=false}
    q=l;beat=i;left=0;frame=null;
  }
  function prepare(){
    stop();
    if(!['A','B','Mine','Bach','Before','Given'].includes(selected))selected=seat;
    if(!order)order=Math.random()<.5?{A:'net',B:'glion'}:{A:'glion',B:'net'};
    const initial=U.write(cold,'net',q);
    readings={Given:q.task.voices,Bach:q.reference,Mine:desk.choir.draft(q).answer,Before:initial};
    decisions={};
    for(const k of seats){
      if(model&&!pair()){
        const result=L.write(model,order[k],q.task,q.open);
        decisions[k]=result.tables;
        readings[k]=result.answer;
      }else readings[k]=model?U.write(model,order[k],q):initial;
    }
    $('Tune').value=q.work;$('Voice').value=q.open;$('Number').value=String(q.phrase);
    const practice=q.work==='269',part=partNames[q.open];
    $('A').parentNode.classList.toggle('isPair',pair());
    text('Title',q.edition+' · '+(practice?'Practice':'Transfer')+' · Phrase '+(q.phrase+1)+' / 6');
    text('Intro',pair()?'Two students share the inner voices. They exchange parts in the second take.':
      'Two students write the '+part+'. Listen for where they part ways. Which line would you sing?');
    text('Solo',pair()?'Both alone':'Solo '+part);press('Solo',solo);
    text('Together',pair()?'Take the alto':'Play together');
    text('Open',pair()?'Write both':'Write mine');
    text('Practice',practice&&q.open!=='AT'?'Next practice phrase':'Teach a phrase');
    text('Exam',practice?'Test this voice':'Next test phrase');
    show('TeachBox',practice&&!pair());
    if(practice&&!pair()){
      const custom=plan.lines[U.index(q)];
      readings.Taught={...q.reference,[q.open]:custom||q.reference[q.open]};
      $('Restore').disabled=!custom||!model;
      text('TeachHint',(q.phrase>=plan.step?'This example is outside the current practice range. ':
        custom?'The class uses your saved example here. ':'Bach supplies the current example. ')+
        'Teaching replaces this practice line, including any borrowed notes. Other drafts stay private.');
    }
    text('TeachMsg','');text('Saved','');
    text('Count',plan.step+' / 6');$('Study').value=String(plan.step);
    for(const id of ['A','B','Both','Reveal','UseA','UseB','Copy','Before','Compare','Save','Teach','Together'])$(id).disabled=!model;
    if(!model){
      text('Progress','Studying the selected phrases on this device…');
      say('Preparing both takes…');
    }else{
      const n=model.memory.A.length+model.memory.T.length;
      const count=plan.lines.filter(Boolean).length;
      text('Progress',n+' Glion memories · '+L.parameters+' network parameters · '+count+' custom '+(count===1?'line':'lines')+' in this session');
      say('Tap a reading below the staff to hear it. Tap a beat to compare its notes.');
    }
    $('Apply').disabled=!model;
    show('Effects',!!model&&custom());
    if(model&&custom()&&$('Trail').open)describeTrace();
    showNames();draw();warmup();
    if($('Report').open)report();
  }
  function showNames(){
    text('Reveal',revealed?'Hide names':'Reveal names');press('Reveal',revealed);
    for(const k of seats)$(k).querySelector('span').textContent=aName(k);
    const diff=differences().length;
    $('Diff').disabled=!diff||!model;$('Excerpt').disabled=!model;
    text('Diff',!model?'Comparing…':diff?'Next difference · '+diff:'Identical lines');
    const sums=seats.map(k=>U.mark(q,readings[k]));
    let message;
    if(!revealed)message='Borrow a beat from either take. Or sing the missing part while the other voices play.';
    else message=seats.map((k,i)=>{
      const m=sums[i],who=title(k)+(pair()? ', '+names[order[other[k]]]+' · tenor':'');
      return k+' is '+who+'. '+m.same+' of '+m.total+' pitches match the edition. '+(m.pass?'Passes the rules.':'Check the voice leading.');
    }).join(' ');
    if(revealed&&q.work==='347'&&q.open==='A'&&q.phrase===0&&sums.every(m=>m.same===7)&&diff===2)message+=' They differ from Bach in two different places. Can you combine their answers?';
    text('Instructions',message);
    show('Lens',revealed&&!!model&&!pair());
    text('Prompt',!pair()?'Choose a beat, then borrow its '+partNames[q.open]+' note.':'Borrow the two middle notes of a chord, then edit each voice separately.');
  }
  function describeBeat(i){
    if($('Lens').hidden||!$('Lens').open||!decisions.A||!decisions.B)return;
    const table=$('Ranks');table.replaceChildren();
    const glion=seats.find(k=>order[k]==='glion');
    const candidates=[];
    for(const k of [glion,other[glion]]){
      const t=decisions[k][i],written=readings[k][q.open][i];
      const best=t.first+t.p.indexOf(Math.max(...t.p)),row=table.insertRow();
      for(const s of [aName(k),H.note(best),H.note(written)])row.insertCell().textContent=s;
      if(best!==written)candidates.push({k,best});
    }
    const hits=decisions[glion][i].hits,n=new Set(hits.flatMap(h=>h.ids)).size;
    text('Memory',n?'Glion retrieved '+n+' distinct practice '+(n===1?'memory':'memories')+
      ' for this beat. A shared rule weighs leaps and parallel motion in both lines.':
      'Glion retrieved no memories here. The common rules still apply.');
    const changes=decisions.A.map((_,j)=>j).filter(j=>seats.some(k=>{
      const {p,first}=decisions[k][j];
      return first+p.indexOf(Math.max(...p))!==readings[k][q.open][j];
    }));
    $('Revision').disabled=!changes.length;
    text('Revision',changes.length?'Next revision · '+changes.length:'No revisions');
    $('Revision').onclick=changes.length?()=>jump(changes.find(j=>j>i)??changes[0]):null;
    const candidate=candidates.find(v=>v.k===seat)||candidates[0];
    if(lastButton!==$('Local')){
      $('Local').disabled=!candidate;
      text('Local',candidate?'Hear '+aName(candidate.k)+' both ways':'Both kept their first choice');
      $('Local').onclick=candidate?()=>{
        if(active()&&desk.active().button==='Local'){stop();return}
        stop();beat=i;
        const {k,best}=candidate,line=readings[k][q.open].slice();
        line[i]=best;readings.Local={...readings[k],[q.open]:line};
        hear('Local',['Local',k],true);
      }:null;
    }
  }
  $('Lens').ontoggle=()=>describeBeat(frame?.column??beat);
  function draw(){
    if(!visible||!readings)return;
    const key=frame?.key||selected,i=frame?.column??beat,answer=readings[key];
    left=J.stave.drawStaff($('Staff'),q,answer,{playing:frame?i:-1,selected:beat,left,labels:H.review(q.task,answer).chords},jump).left;
    describeBeat(i);
    text('Take',!model&&other[key]?'Starting line':title(key));
    text('Time',C.atBeat(q,i)+' · '+(i+1)+'/'+q.size);
    text('Position',pitches(key,i));
    $('PrevBeat').disabled=i===0;$('NextBeat').disabled=i===q.size-1;
    for(const k of keys){
      press(k,key===k);$(k).querySelector('strong').textContent=pitches(k,i);
    }
    text('UseA','Borrow A · '+pitches('A',i));text('UseB','Borrow B · '+pitches('B',i));
    if(lastButton!==$('Compare'))text('Compare',seat+' before & after');
    text('Copy','Copy '+(other[key]?key:seat)+' to mine');
    const gaps=H.review(q.task,readings.Mine).missing;
    text('MineText',gaps?'My draft · '+gaps+(gaps===1?' note':' notes')+' still open. Borrowed notes get a star in the editor.':
      'My draft is complete. Compare it with the others or revise it at the chorale desk.');
    text('Export',title(selected)+' · '+q.edition+' · phrase '+(q.phrase+1)+'. Exports include all sounding parts.');
  }
  function jump(i){
    if(i<0||i>=q.size)return;
    if(frame)selected=frame.key;
    if(other[selected])seat=selected;
    stop();beat=i;draw();
    say('A · '+pitches('A',i)+'     B · '+pitches('B',i)+'     Mine · '+pitches('Mine',i));
  }
  function borrow(k,all){
    beat=frame?.column??beat;stop();
    if(!model||!desk.choir.borrow(q,readings[k],all?null:beat))return;
    seat=k;selected='Mine';readings.Mine=desk.choir.draft(q).answer;
    say((all?'Copied '+k:'Borrowed '+k+' at '+C.atBeat(q,beat))+'. Undo is available under Edit my draft.');
    draw();
  }
  // Pause between small batches to leave room for paint and navigation.
  // Jobs are private to one revision. Never resume a superseded job.
  function study(next,notice='',verified=null,focus='A'){
    stop();cancelFile();
    const job=++revision;
    arrangement=null;text('MusicFile','');
    plan=next;stats=null;trail=null;where=0;order=null;model=verified;selected=focus;seat='A';revealed=false;
    prepare();
    if(model){say(notice);return}
    const work=L.steps(U.practice(plan));
    function run(){
      if(!visible||job!==revision)return;
      if(active()){G.setTimeout(run,80);return}
      const start=performance.now();
      do{
        const v=work.next();
        if(v.done){
          model=v.value;if(!custom())original={step:plan.step,model};prepare();
          if(notice){say(notice);text('TeachMsg',notice)}
          return;
        }
      }while(performance.now()-start<8);
      G.setTimeout(run,0);
    }
    G.setTimeout(run,0);
  }
  function report(){
    if(!model){$('Rows').replaceChildren();text('Results','Studying…');text('Note','');return}
    if(!stats){
      stats=[];
      for(const [label,m,s] of [['Before',cold,'net'],['Glion',model,'glion'],['Network',model,'net']]){
        let hits=0,total=0,ok=0;
        for(let i=0;i<6;i++)for(const part of ['A','T']){
          const l=C.lesson('347',i,part),a=U.mark(l,U.write(m,s,l));
          hits+=a.same;total+=a.total;ok+=Number(a.pass);
        }
        stats.push([label,hits+' / '+total,ok+' / 12']);
      }
    }
    text('Results','BWV 347 after '+plan.step+' practice phrases from BWV 269. Exact notes and part-writing checks measure different things.');
    const tbody=$('Rows');tbody.replaceChildren();
    for(const record of stats){
      const row=tbody.insertRow();
      for(const word of record)row.insertCell().textContent=word;
    }
    text('Note',q.work==='269'?'The current tune is for practice. Test drafts never enter these examples.':
      'The students never train on this tune. The app checks their answers after the parts have been written.');
  }
  // Full-length accompaniment uses the same task and learners as the desk.
  // Build the arrangement once per practice plan, instrumentation and tempo.
  let arrangement=null,liveConcert=false;
  const concertKeys=['Concert','Guide','Minus','Backing','Ensemble'];
  const performanceMode={Concert:'all',Guide:'solo',Minus:'minus'};
  function concert(){
    if(!arrangement&&model)arrangement=U.recital(model,{bpm:+$('Tempo').value,colour:$('Tone').value,first:$('Lead').value});
    return arrangement;
  }
  function cue(clip,idx){
    const m=clip.marks[idx],next=clip.marks[idx+1],k=$('Lane').value;
    const entry=m.phrase===-1;
    const t=concert().takes[entry?0:m.phrase];
    const author=k==='A'?t.alto:t.alto==='net'?'glion':'net';
    text('Role',entry?'Count in · '+(m.beat+1)+' of 3':'Phrase '+(m.phrase+1)+' / 6 · beat '+(m.beat+1)+' · '+names[author]+' '+partNames[k]);
    text('Pitch',H.note(m.n));
    text('Ahead',entry?(m.beat<2?'Enter on 4':'Enter next'):next?
      (next.column===m.column&&next.phrase===m.phrase?'Hold':(next.phrase!==m.phrase?'Next phrase · ':'Next · ')+H.note(next.n)):'End');
    text('Line',t.answer[k].map((n,i)=>!entry&&i===m.column?'['+H.note(n)+']':H.note(n)).join(' '));
  }
  function warmup(){
    if(!$('Recital').open)return;
    for(const id of concertKeys)$(id).disabled=!model;
    if(!model){text('Role','Preparing…');for(const id of ['Pitch','Ahead','Line','Arrival'])text(id,'');return}
    const t=concert(),k=$('Lane').value;
    const c=U.rehearse(t,k,'solo',false);
    cue(c,0);
    text('Role','Start on · '+partNames[k]+' · '+$('Tempo').value+' BPM');
    text('Ahead','Enter on 4');
    const fourth=t.takes[3].answer;
    text('Arrival','Listen to the end of phrase four. The alto lands on '+H.note(fourth.A.at(-1))+
      ' and the tenor on '+H.note(fourth.T.at(-1))+' above B. Switch the first alto and compare.');
  }
  $('Recital').ontoggle=()=>{if($('Recital').open)warmup();else if(liveConcert)stop()};
  function adjust(){
    stop();arrangement=null;text('MusicFile','');warmup();
  }
  $('Lane').onchange=$('Lead').onchange=adjust;
  for(const id of Object.keys(performanceMode))$(id).onclick=()=>hear(id,[],false,null,performanceMode[id]);
  $('Backing').onclick=$('Ensemble').onclick=event=>{
    if(!model)return;
    stop();
    const full=event.currentTarget.id==='clEnsemble',k=$('Lane').value,lead=$('Lead').value;
    const base='Open-Jam-BWV-347-'+lead+'-first';
    if(full)desk.save(C.midi(concert()),'audio/midi',base+'.mid');
    else desk.save(J.phraseWav(U.rehearse(concert(),k,'minus')),'audio/wav',base+'-without-'+partNames[k]+'.wav');
    text('MusicFile',full?'Prepared all four parts with the pickup.':'Prepared the backing track without '+partNames[k]+', including the count in.');
  };
  function clearPlayback(reason){
    frame=null;
    if(liveConcert){liveConcert=false;warmup()}
    if(lastButton){lastButton.textContent=lastText;lastButton=null}
    text('Both','Hear A then B');
    $('Both').disabled=!model;
    draw();
    if(reason)say(reason);
  }
  let lastButton=null,lastText='';
  function song(keys,short=false,exportAll=false){
    const from=short?Math.max(0,beat-1):0,to=short?Math.min(q.size,beat+2):q.size;
    const listen=solo&&!exportAll&&!keys.includes('Given')?'open':'all';
    return U.sequence(q,keys.map(k=>k==='Bach'?'source':readings[k]),
      {from,to,listen,bpm:+$('Tempo').value,colour:$('Tone').value,breath:!short});
  }
  async function hear(id,orderKeys,short=false,ear=null,performance=null){
    if(active()&&desk.active().button===id){stop();return}
    stop();
    const set=k=>{selected=k;if(other[k])seat=k};
    if(!ear&&!performance)set(orderKeys[0]);
    const clip=performance?U.rehearse(concert(),$('Lane').value,performance):ear?U.earMusic(quiz,ear,{bpm:+$('Tempo').value,colour:$('Tone').value}):song(orderKeys,short);
    if(!clip.events.length){draw();say('That part is empty. Add a note or turn off solo.');return}
    let s;
    try{
      s=desk.create('classroom');s.button=id;
      lastButton=keys.includes(id)?$(id).querySelector('span'):$(id);
      lastText=lastButton.textContent;
      lastButton.textContent='Stop';
      $('Both').disabled=false;
      if(id!=='Both'&&!ear)text('Both','Stop');
      s.order=orderKeys;
      if(performance){liveConcert=true;text('MusicFile','')}
      else if(!ear){
        say(orderKeys.map(title).join(' → ')+(solo&&id!=='Given'?' · open parts only.':'.'));
        draw();
      }
      await s.resume;if(desk.active()!==s)return;
      s.ready=true;
      const start=s.ctx.currentTime+.08;
      let j=0,mark;
      function tick(){
        if(desk.active()!==s)return;
        const now=s.ctx.currentTime,dt=now-start;
        if(dt>=clip.length){
          if(ear==='all'&&!heard){
            heard=true;
            if(score[round]===undefined){
              $('VoteA').disabled=$('VoteB').disabled=false;
              text('Verdict','Listen to A and B. Which one was inside the phrase?');
            }
          }
          desk.finish();return;
        }
        while(j<clip.events.length&&clip.events[j].time<=dt+.15){
          const e=clip.events[j++];
          if(start+e.time>=now-.03)desk.sound(s,e,start);
        }
        if(ear)return;
        const m=clip.marks.findLast(v=>v.time<=dt);
        if(!m||mark===m)return;
        mark=m;
        if(performance){cue(clip,clip.marks.indexOf(m));return}
        const key=orderKeys[m.take];
        set(key);frame={key,column:m.column};
        draw();
      }
      tick();
      s.timer=G.setInterval(()=>{try{tick()}catch{desk.finish('Playback paused. Try playing again.')}},24);
    }catch{
      if(s&&desk.active()===s)desk.finish();
      if(performance)text('MusicFile','Audio unavailable. Try the full browser.');
      else if(ear)text('Verdict','Open the full browser to use audio.');
      else say('Audio unavailable. Try the full browser.');
    }
  }
  function settings(on){
    show('Settings',on);$('Choose').setAttribute('aria-expanded',String(on));
    text('Choose',on?'Close':'Change lesson');
  }
  function change(work,i,part){
    stop();cancelFile();pick(C.lesson(work,i,part));selected=seat;prepare();
  }
  const top=()=>$('Heading').scrollIntoView({block:'start'});
  for(let i=1;i<=6;i++)$('Number').add(new Option(i+' of 6',String(i-1)));
  $('Choose').onclick=()=>settings($('Settings').hidden);
  $('Done').onclick=()=>settings(false);
  $('Tune').onchange=$('Voice').onchange=$('Number').onchange=()=>change($('Tune').value,+$('Number').value,$('Voice').value);
  $('Next').onclick=()=>change(q.work,(q.phrase+1)%6,q.open);
  $('Practice').onclick=()=>{
    change('269',q.work==='269'&&!pair()?(q.phrase+1)%6:q.phrase,pair()?'A':q.open);
    top();
    say('Write your line, then choose Teach my line to use it as an example.');
  };
  $('Exam').onclick=()=>{change('347',q.work==='347'?(q.phrase+1)%6:q.phrase,q.open);top()};
  $('Together').onclick=()=>{
    change(q.work,q.phrase,pair()?'A':'AT');top();hear('Both',seats);
  };
  $('Open').onclick=$('Edit').onclick=()=>desk.write(q,frame?.column??beat);
  $('PrevBeat').onclick=()=>jump((frame?.column??beat)-1);
  $('NextBeat').onclick=()=>jump((frame?.column??beat)+1);
  $('Diff').onclick=()=>{
    const ix=differences();
    if(ix.length)jump(ix.find(i=>i>(frame?.column??beat))??ix[0]);
  };
  $('Reveal').onclick=()=>{stop();revealed=!revealed;showNames();draw();say(revealed?(pair()?'Each button names the alto. The other student sings tenor.':'A · '+aName('A')+'     B · '+aName('B')+'. Compare the pitches below.'):'Names hidden. Listen again.')};
  $('Solo').onclick=()=>{stop();solo=!solo;press('Solo',solo);say(solo?'Hear only the open parts on the next play.':'Hear the whole texture.')};
  $('UseA').onclick=()=>borrow('A',false);$('UseB').onclick=()=>borrow('B',false);
  $('Copy').onclick=()=>borrow(seat,true);
  for(const id of [...keys,'Before','Given','Taught'])$(id).onclick=()=>hear(id,[id]);
  $('Both').onclick=()=>active()?stop():hear('Both',seats);
  $('Compare').onclick=()=>hear('Compare',['Before',seat]);
  $('Excerpt').onclick=()=>hear('Excerpt',seats,true);
  $('Tempo').oninput=()=>{stop();text('Rate',$('Tempo').value+' BPM')};
  $('Tempo').onchange=$('Tone').onchange=adjust;
  $('Study').oninput=()=>text('Count',$('Study').value+' / 6');
  $('Study').onchange=()=>study({...plan,step:+$('Study').value});
  $('Teach').onclick=()=>{
    stop();
    try{
      const next=U.replace(plan,q,readings.Mine[q.open]);
      if(plan.lines[U.index(q)]&&!G.confirm('Replace your previous teaching example with this line?'))return;
      $('Trail').open=true;
      study(next,'Both students studied your line. Open Follow one note to hear what carried over.');
    }catch(e){text('TeachMsg',e.message)}
  };
  $('Restore').onclick=()=>{if(G.confirm('Remove this teaching example and restore Bach’s line?'))study(U.replace(plan,q,null),'Bach’s practice line restored.')};
  $('Report').ontoggle=()=>{if($('Report').open)report()};
  function describeTrace(){
    if(!custom()||!model)return;
    if(!trail){
      // Freeze the curriculum length when isolating an editorial change.
      if(!original||original.step!==plan.step)original={step:plan.step,model:U.train({...U.fresh(),step:plan.step})};
      trail=U.trace(original.model,model);
    }
    const {notes,counts}=trail;
    text('Changes','Against the same '+plan.step+' practice phrases with the original notes, Glion changed '+
      counts.glion+' of 96 pitches and the network changed '+counts.net+' of 96.'+
      (notes.length?' Listen to the original result first, then the new one.':' A memory or weight can change even if no selected pitches change.'));
    show('Follow',notes.length>0);
    if(!notes.length)return;
    const t=notes[where],l=C.lesson('347',t.phrase,t.part);
    text('TraceNote',(where+1)+' / '+notes.length+' · '+names[t.seat]+' · '+partNames[t.part]+
      ' · BWV 347, phrase '+(t.phrase+1)+' · '+C.atBeat(l,t.column)+' · '+H.note(t.earlier)+' → '+H.note(t.later));
  }
  $('Trail').ontoggle=()=>{if($('Trail').open)describeTrace()};
  $('Demo').onclick=()=>{
    if(active()&&desk.active().button==='Demo'){stop();return}
    const demo=U.experiment();
    change('269',0,'A');beat=6;
    readings.Edition=demo.q.reference;readings.Example=demo.answer;
    top();hear('Demo',['Edition','Example'],true);
  };
  $('Apply').onclick=()=>{
    if((custom()||plan.step!==6)&&!G.confirm('Use the six-phrase example in place of your class? Save your class file first if needed.'))return;
    if(!custom()&&plan.step===6)original={step:plan.step,model};
    study(U.experiment().plan,'C4 taught. Choose Hear the change to compare the two results.');
  };
  $('UndoExamples').onclick=()=>{
    if(G.confirm('Restore the original lines for all practice phrases? Your drafts stay here.'))
      study({...U.fresh(),step:plan.step},'Original examples restored.');
  };
  $('Later').onclick=()=>{
    if(!trail?.notes.length)return;
    stop();where=(where+1)%trail.notes.length;describeTrace();
  };
  $('ListenEffect').onclick=()=>{
    if(active()&&desk.active().button==='ListenEffect'){stop();return}
    if(!trail?.notes.length)return;
    const t=trail.notes[where];
    change('347',t.phrase,t.part);beat=t.column;
    revealed=true;showNames();
    seat=seats.find(k=>order[k]===t.seat);
    readings.Earlier=U.write(original.model,t.seat,q);
    top();hear('ListenEffect',['Earlier',seat],true);
  };
  function tally(){
    text('Tally',score.length+' / 12 attempted · '+score.filter(Boolean).length+
      ' identified on the first choice. These results stay in this session.');
  }
  function newQuestion(){
    stop();heard=false;quiz=U.ear(round,Math.random()<.5);
    text('Round','Ear training   /   '+(round+1)+' of 12');
    text('Question',quiz.q.edition+' · phrase '+(quiz.q.phrase+1)+'. Listen for the '+partNames[quiz.k]+
      ' inside the four voices. Then listen to each line alone.');
    $('VoteA').disabled=$('VoteB').disabled=true;
    show('Solution',false);text('Verdict','Hear the whole passage to unlock the choices.');
    $('Hearing').scrollTop=0;tally();
  }
  function openEar(){
    stop();
    if(!quiz)newQuestion();
    if($('Hearing').showModal)$('Hearing').showModal();
    else $('Hearing').setAttribute('open','');
  }
  function closeEar(){
    stop();
    if($('Hearing').close)$('Hearing').close();
    else $('Hearing').removeAttribute('open');
  }
  function vote(letter){
    if(!heard||score[round]!==undefined)return;
    stop();
    const {first,k,i,q:l,from,to,why,right,wrong}=quiz;
    const expected=first?'A':'B',correct=expected===letter;
    score.push(correct);tally();
    $('VoteA').disabled=$('VoteB').disabled=true;
    text('Verdict',(correct?'You heard it. ':'Listen again. ')+expected+' carried the '+partNames[k]+
      ' line. The other reading used '+H.note(wrong[k][i])+' in place of '+H.note(right[k][i])+'.');
    const strip=$('Mini');strip.replaceChildren();
    for(let j=from;j<to;j++){
      const span=document.createElement('span');
      span.textContent=J.stave.spelling(l,right[k][j]);if(i===j)span.className='hit';strip.append(span);
    }
    text('Why',why);show('Solution',true);
    text('EarNext',round===11?'Start over':'Next phrase');
    $('Resolved').focus({preventScroll:true});$('Solution').scrollIntoView({block:'nearest'});
  }
  $('Ear').onclick=openEar;$('Close').onclick=closeEar;
  $('Hearing').oncancel=stop;
  $('HearTexture').onclick=()=>hear('HearTexture',[],false,'all');
  for(const k of seats){
    $('Test'+k).onclick=()=>hear('Test'+k,[],false,k);
    $('Vote'+k).onclick=()=>vote(k);
  }
  $('Resolved').onclick=()=>hear('Resolved',[],false,'answer');
  $('EarNext').onclick=()=>{
    round=(round+1)%12;if(!round)score=[];
    newQuestion();$('HearTexture').focus({preventScroll:true});
  };
  $('WorkHere').onclick=()=>{
    closeEar();change(quiz.q.work,quiz.q.phrase,quiz.k);
    desk.write(q,quiz.i);
  };
  function cancelFile(){++fileRequest;proposal=null;show('Import',false)}
  $('Save').onclick=()=>{
    if(!model)return;
    desk.save(U.pack(plan,model),'application/json','Open-Jam-Class.json');
    text('Saved','Class file prepared. Reopen it to reconstruct both students.');
  };
  $('Load').onclick=()=>$('File').click();
  $('File').onchange=async()=>{
    const f=$('File').files[0];$('File').value='';cancelFile();
    const id=fileRequest;
    if(!f)return;
    try{
      if(!f.size||f.size>98304)throw Error();
      const data=await f.text();if(id!==fileRequest)return;
      stop();proposal=U.unpack(data);
      const {plan:p}=proposal;
      text('Preview',p.step+' practice phrases · '+p.lines.filter(Boolean).length+' custom lines. Replace the current class? Drafts stay on this device.');
      show('Import',true);text('Saved','');
    }catch{if(id===fileRequest)text('Saved','Choose a valid class file up to 96 KiB. Nothing changed.')}
  };
  $('Accept').onclick=()=>{
    if(!proposal)return;
    study(proposal.plan,'Class opened. Choose a phrase to listen.',proposal.model);
    text('Saved','Class restored and checked against its examples.');
  };
  $('Cancel').onclick=()=>{cancelFile();text('Saved','Class unchanged.')};
  $('Reset').onclick=()=>{
    if(G.confirm('Remove personal teaching examples and start before practice? Your drafts stay here.')){
      study({...U.fresh(),step:0},'Zero practice. Move the slider to study more phrases.');
      text('Saved','Reset. Your drafts are unchanged.');
    }
  };
  for(const id of ['Midi','Wav'])$(id).onclick=()=>{
    stop();
    const clip=song([selected],false,true);
    const base='Open-Jam-'+q.work+'-'+(q.phrase+1)+'-'+(other[selected]?'take-':'')+selected;
    if(id==='Midi')desk.save(C.midi(clip),'audio/midi',base+'.mid');
    else desk.save(J.phraseWav(clip),'audio/wav',base+'.wav');
    text('Saved','Prepared '+title(selected)+' with all its sounding parts.');
  };
  if(G.ResizeObserver)new G.ResizeObserver(draw).observe($('Staff'));
  return {pick,clearPlayback,show(){
    visible=true;settings(false);
    if(model)prepare();else study(plan,'',null,selected==='Bach'?'Bach':'A');
    if(firstEntry&&G.location.hash==='#ear-lesson')openEar();
    if(firstEntry&&G.location.hash==='#sing')$('Recital').scrollIntoView({block:'start'});
    if(firstEntry&&G.location.hash==='#one-note')$('Trail').scrollIntoView({block:'start'});
    firstEntry=false;
  },leave(){
    visible=false;++revision;cancelFile();
  }};
}
J.bindClassroom=bindClassroom;
})(globalThis);
