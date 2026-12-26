/* A cue-led rehearsal. One shared transport, with no storage, network,
   recorded input or permission request until Use mic is selected. */
(function(G){
'use strict';
const J=G.OpenJam,B=J.phrasing,$=id=>document.getElementById('br'+id);
const text=(id,t)=>{$(id).textContent=t};
const show=(id,on)=>{$(id).hidden=!on};
const say=msg=>text('Status',msg);
const elapsed=(s,time=s.ctx.currentTime)=>Math.round(1000*(time-s.base));
const label=(q,i)=>q?J.stave.spelling(q,q.original[0][i].n):'Beat '+(i%4+1);
const playNames={steady:'Pulse',live:'Follow',pair:'Both'};
const origin={taps:'Your taps',mic:'Mic timing',file:'Recording timing',return:'Your entrance',example:'Example'};

function bindBreath(desk){
  const acoustic=s=>s.method==='mic'||s.method==='file';
  const live=()=>desk.active()?.mode==='breath'?desk.active():null;
  const mine=new Map();
  let work='347',q,light,chosen,songs,source,position=-1,fileId=0;
  const playing=()=>!document.getElementById('breath').hidden;
  function paint(i){
    if(position===i)return;
    position=i;
    if(q)light(i);
    else Array.from($('Beats').children).forEach((v,k)=>v.classList.toggle('brActive',i%8===k));
  }
  const shaping=()=>!!q&&$('Key').checked;
  function home(){
    paint(-1);
    show('Fourth',!!q);show('State',!q);
    text('State',q?'Your entrance':'Your pulse');
    text('Count',q?'8 notes':'Up to 32 beats');
    text('Tap',q?(shaping()?'Press the first ':'Tap the first ')+label(q,0).slice(0,-1):'Tap the beat');
    text('Next',q?'1 / 8':'4 / 4');
  }
  let taking=false,starter=null;
  // Whether the latest press came from the keyboard rather than a pointer.
  // A pointer press also forgets the starter, so a mouse or touch Stop after
  // a keyboard start leaves focus on the pad, not on the starting control.
  let viaKeys=false;
  document.addEventListener('keydown',()=>{viaKeys=true},true);
  for(const t of ['pointerdown','mousedown'])document.addEventListener(t,()=>{viaKeys=false;starter=null},true);
  function lock(s){
    const busy=!!s,perform=busy&&!s.listen;
    const focus=document.activeElement,before=taking;taking=busy;
    const locked=busy&&s.method!=='taps';
    show('Fourth',!busy&&!!q);show('State',busy||!q);
    for(const k of ['Work','Choice','Wav','Midi','Save','Load','Share'])$(k).disabled=busy;
    $('Clear').disabled=busy||!mine.has(work);
    $('Pad').disabled=locked||!!s?.closing;
    $('Key').disabled=busy;show('Recording',!busy);
    show('KeyLabel',!!q&&(!busy||s.method==='taps'));
    for(const k of ['Steady','Follow'])$(k).disabled=perform;
    $('Both').disabled=perform;
    $('Both').querySelector('span').textContent=busy&&s.listen?'Stop playback':'Hear both';
    $('Both').querySelector('use').setAttribute('href',busy&&s.listen?'#stop':'#play');
    for(const k of ['Return','Mic'])show(k,!busy);
    show('Stop',busy);
    text('StopLabel',perform&&!q&&s.method!=='return'?'Stop & keep rhythm':'Stop');
    // A take hides the button that started it, and its end hides Stop.
    // For a keyboard start, keep focus on a control that stays visible, and
    // bring it back to the starting control at the end. A mouse start leaves
    // focus alone, so Space on the page still taps.
    if(busy&&!before&&focus&&viaKeys){
      if(['Return','Mic','Recording','Fourth'].some(k=>$(k)===focus)){starter=focus;$('Stop').focus({preventScroll:true})}
      else if(focus===$('Pad'))starter=focus;
    }else if(!busy&&before){
      const back=starter;starter=null;
      if(focus===$('Stop')||back&&[document.body,null,$('Pad')].includes(focus))
        (back&&!back.hidden&&!back.disabled?back:$('Pad')).focus({preventScroll:true});
    }
  }
  function clearPlayback(reason){
    $('Pad').classList.remove('brDown');lock(null);home();show('Needle',false);
    for(const m of $('Plot').querySelectorAll('.lit'))m.classList.remove('lit');
    say(reason||'Stopped. Tap to start a new take.');
  }
  function plot(){
    const max=Math.max(songs.steady.length,songs.live.length);
    for(const key of ['A','B']){
      const row=$('Row'+key);row.replaceChildren();
      for(const c of chosen.cues){
        const mark=document.createElement('b');
        const ms=key==='A'?chosen.line[c.i].at*songs.p:c.heard;
        mark.style.left=(.1*ms/max)+'%';
        if(key==='B'&&c.action==='return')mark.className='entry';
        row.append(mark);
      }
    }
    $('Plot').setAttribute('aria-label','Expected partner entrances at '+songs.p+
      ' milliseconds per beat. Follow cues at '+chosen.cues.map(c=>c.heard).join(', ')+' milliseconds.');
  }
  function insight(){
    const linked=chosen.cues.find(c=>c.action==='link');
    if(linked)return 'The previous note lasted almost to cue '+(linked.i+1)+'. Hear the lower voices come back together, softly.';
    const breath=chosen.cues.find(c=>c.action==='return');
    if(breath){
      const v=breath.i;
      const answer=q?'only the bass joins '+label(q,v):'only the kick returns';
      return 'After '+(breath.gap/1000).toFixed(2)+' seconds, '+answer+
        ' on cue '+(v+1)+'.'+(v<chosen.cues.length-1?' Listen for the rest of the ensemble on the next cue.':'');
    }
    const m=chosen.cues.find(c=>['quick','broad'].includes(c.action))||
      chosen.cues.find(c=>['early','late'].includes(c.action));
    if(!m)return chosen.cues.length<3?'One interval gives a first pulse. Try a longer line.':
      'The gaps stay close to the pulse. Try changing the fifth entrance.';
    const fast=m.error<0;
    return 'Cue '+(m.i+1)+' arrives '+Math.abs(m.error)+' ms '+(fast?'earlier':'later')+
      ' than the previous pulse predicts. '+(fast?'The partner pares back the offbeats.':
        q?'The lower voices let the notes ring longer.':'The cymbal rings longer.');
  }
  function trace(){
    const taps=chosen.cues.map(c=>c.t),share=work==='347'&&J.listening.validTaps(taps);
    show('Share',share);
    text('Transfer',share?'Copy just these eight onsets into the listening book. Its two pianists can look ahead.':
      'As if accepts BWV 347 with gaps of 250 to 2,000 ms. Longer breaths stay here.');
    text('Timing',origin[source]+' · Gaps in milliseconds. Each prediction uses the previous cues and the written note lengths. A minus sign means earlier.');
    const rows=$('Rows');rows.replaceChildren();
    for(const c of chosen.cues){
      const r=rows.insertRow();
      if(c.action==='return')r.className='breathCue';
      const word=q?label(q,c.i):String(c.i+1);
      for(const value of [q?(c.i+1)+' · '+word:word,c.i?c.gap:'—',
        c.error===null?'—':(c.error>0?'+':'')+c.error,B.names[c.action]])r.insertCell().textContent=value;
    }
    const fingers=chosen.cues.filter(c=>c.lift!=null);
    const articulation=fingers.length?' Key lengths in ms · '+fingers.map(c=>(c.i+1)+' ('+(c.lift-c.t)+')').join(', ')+'.':'';
    const lag=['mic','file'].includes(source)?' The onset detector needs a little time. Replay preserves the delay between each estimated onset and decision.':'';
    text('Explanation','One change affects touch. Two in the same direction pull the pulse with you. A long gap keeps the old pulse for the return. Timing alone cannot say why a player paused.'+lag+articulation);
  }
  function select(choice){
    $('Choice').querySelector('[value="mine"]').disabled=!mine.has(work);
    $('Choice').value=choice;
    const take=choice==='mine'?mine.get(work):{b:B.example(work,choice),source:'example'};
    chosen=take.b;source=take.source;songs=B.compare(chosen);
    text('Duration',Math.ceil(songs.pair.length)+' s');
    text('About','First, a partner keeps time. Then one waits for each cue. '+(q?'The melody is identical.':'The wood tap plays the same rhythm twice.'));
    text('Result',insight());plot();trace();
    const both=songs.pair.length<=90;
    text('Wav',both?'WAV · both':'WAV · follow');
    text('SaveText',origin[source]+' · '+(q?'BWV '+work:'Drums')+
      '. '+(both?'The WAV plays Pulse then Follow.':'Over 90 seconds together. The WAV keeps Follow.')+
      ' MIDI keeps the responsive arrangement. Save timing to reopen this take. All replay sounds are synthesized.');
    $('Clear').disabled=!mine.has(work);text('FileMsg','');
  }
  function setWork(key,choice){
    work=key;$('Work').value=work;q=B.score(work);position=-1;
    const held=$('Choice').querySelector('[value="hold"]');held.hidden=held.disabled=!q;
    show('KeyLabel',!!q);
    show('Staff',!!q);show('Beats',!q);
    if(q)light=J.stave.melody($('Staff'),q);
    else{
      $('Beats').replaceChildren();
      for(let i=0;i<8;i++){
        const el=document.createElement('span');el.textContent=i%4+1;$('Beats').append(el);
      }
      $('Beats').setAttribute('aria-label','Two bars of four beats. Play one attack per beat.');
    }
    text('Invite',work==='347'?'Try four steady A’s. Wait before B. Hear who comes back with you.':
      work==='269'?'Let the first D linger. Then fit the short C between the second D and B.':
      'Play one clear stroke per beat. Leave a gap. The drummer waits for you.');
    select(choice||(mine.has(work)?'mine':'breath'));
    home();say('Tap every note yourself, or choose Lead the return and take just the fifth entrance.');
  }
  $('Work').onchange=()=>{if(!live()){fileId++;setWork($('Work').value)}};
  $('Choice').onchange=()=>{if(!live()){fileId++;select($('Choice').value);say('Ready. Choose Hear both or tap to play.')}};
  $('Share').onclick=()=>{if(!live()&&work==='347')desk.share(chosen.cues.map(c=>c.t))};

  // Only playback can see a finished take. Capture below never reads songs.
  function listen(key){
    if(live()){
      if(!live().listen)return;
      const same=live().listen===key;desk.finish();
      if(key==='pair'||same)return;
    }
    try{
      const demo=key==='fourth'?B.fourth(work):null;
      const s=desk.create('breath'),song=demo?demo.pair:songs[key];
      const twice=demo||key==='pair',split=demo?.split??songs.split;
      const cues=demo?.cues??chosen.cues;
      fileId++;s.listen=key;s.base=s.ctx.currentTime+.065;s.ready=true;lock(s);
      let next=0,part='';
      show('Needle',!demo);text('Next',demo?'Study':'Replay');
      const play=()=>{
        if(s!==live())return;
        const t=s.ctx.currentTime-s.base;
        if(t>=song.length){desk.finish('Listen again, or try the entrance in your own time.');return}
        while(next<song.events.length&&song.events[next].time<=t+.12){
          const e=song.events[next++];
          if(e.time>=t-.045)desk.sound(s,e,s.base);
        }
        const side=!twice?key:t<split?'steady':'live';
        const time=Math.max(0,t-(twice&&side==='live'?split:0));
        if(twice&&side==='steady'&&time>=(demo?.first??songs.steady).length){
          text('State','A breath');paint(-1);show('Needle',false);return;
        }
        const index=cues.findLastIndex(c=>c.t<=1000*time);
        paint(index);text('Count',Math.max(0,index+1)+' / '+cues.length);
        if(demo){
          if(side!==part){
            part=side;const first=part==='steady';
            text('State',first?'I · The pause':'II · The hold');
            text('Tap',first?'Released early':'Held across');
            say(first?'The fourth note dies away. Listen for the bass under the fifth.':
              'Same eight entrances. Hold the fourth note longer and the voices return together.');
          }
          return;
        }
        if(side!==part){
          part=side;show('Needle',true);text('State',playNames[part]);
          text('Tap',part==='steady'?'Keeping time':'Following you');
          say(part==='steady'?'Pulse · the partner keeps the opening pace.':'Follow · the partner takes each cue as it comes.');
        }
        const ratio=time/Math.max(songs.steady.length,songs.live.length);
        $('Needle').style.width='calc((100% - var(--pad)) * '+ratio+')';
        const k=part==='steady'?'A':'B';
        const beat=chosen.cues.findLastIndex(c=>(k==='A'?chosen.line[c.i].at*songs.p:c.heard)<=1000*time);
        for(const id of ['A','B'])Array.from($('Row'+id).children).forEach((m,i)=>m.classList.toggle('lit',k===id&&i===beat));
      };
      s.timer=G.setInterval(play,21);play();
    }catch{if(live())desk.finish();say('Playback unavailable. Try a browser with Web Audio.')}
  }
  $('Fourth').onclick=()=>listen('fourth');
  $('Both').onclick=()=>listen('pair');$('Steady').onclick=()=>listen('steady');$('Follow').onclick=()=>listen('live');
  function emit(s){
    const b=s.b;
    while(s.sent<b.events.length){
      const e=b.events[s.sent++];
      // On the mic and on a recording the musician supplies the upper voice.
      if(e.source==='guest'&&acoustic(s))continue;
      const release=desk.sound(s,e,s.base);
      if(release)s.damp.push(release);
    }
  }
  function lift(s){
    if(!s?.b?.down||s!==live())return;
    if(!s.b.release(Math.min(elapsed(s),s.b.last.t+3000)))return;
    for(const damp of s.damp)damp();
    s.damp=[];s.key=null;
    $('Pad').classList.remove('brDown');
    if(s.closing){
      s.done=Math.max(s.done,s.ctx.currentTime+.145);
      $('Pad').disabled=true;keep(s);
    }
    else if(s.b.waiting){text('State','Leaving space');say('Lifted. The next entrance is yours.')}
  }
  function keep(s){
    const b=s.b;
    if(s.kept||!b||b.down||(q?!b.full:b.cues.length<2))return false;
    mine.set(work,{b,source:s.method});s.kept=true;fileId++;
    select('mine');lock(s);return true;
  }
  function complete(s){
    lift(s);keep(s);
    desk.finish('My take is ready. Hear both partners with the same '+(q?'melody.':'rhythm.'));
  }
  function end(s){
    if(s.method==='mic')desk.dropMic(s);
    $('Pad').disabled=!s.b.down;text('Tap','Let it ring');text('Next','');
    say('Last cue. Let the phrase finish.');
    s.closing=true;s.auto=null;
    if(!s.b.pending.length)keep(s);
    s.done=s.ctx.currentTime+(q?Math.max(1.93*s.b.p, s.b.line[7].len*s.b.p)/1000+.16:1.05);
  }
  function cue(s,onset,key=null){
    if(live()!==s||s.closing||onset<(s.base-.05))return;
    const b=s.b;
    if(!b.last)s.base=onset;
    const t=elapsed(s,onset),heard=acoustic(s)?Math.max(t,elapsed(s)):t;
    const down=key!==null&&s.method==='taps'&&shaping();
    if(!b.hit(t,heard,down)){
      if(s.method==='taps')say('Try again with a little more space between taps.');
      return;
    }
    if(down){s.key=key;$('Pad').classList.add('brDown')}
    emit(s);s.rest=false;
    const c=b.last,n=c.i+1;
    const guided=s.method==='return';
    paint(c.i);text('Count',n+' / '+(guided?8:b.line.length));
    text('State',B.names[c.action]);
    if(b.full||guided&&n===8){end(s);return}
    s.auto=guided&&n!==4?heard+Math.round(720*b.line[c.i].len):null;
    $('Pad').disabled=guided&&n!==4||acoustic(s);
    // At the entrance, Space must reach the pad, not Stop.
    if(guided&&n===4&&starter&&document.activeElement===$('Stop'))$('Pad').focus({preventScroll:true});
    text('Next',q||guided?(n+1)+' / 8':(n+1)+' / 32');
    const next=label(q,n);
    text('Tap',s.auto!==null?'Listen…':s.method==='file'?'Next · '+next:s.method==='mic'?'Play '+next:guided?'Bring them back':q?(shaping()?'Press ':'Tap ')+next:'Tap the beat');
    if(guided){
      say(n<4?'Listen to the first four. You choose when the fifth enters.':
        n===4?'Your entrance. Touch the pad whenever you’re ready.':'That was your cue. Listen to the finish.');
    }else{
      const extra=c.action==='link'?'All voices together.':c.action==='return'?(q?'Bass alone under the melody.':'Just the kick.'):
        c.action==='quick'||c.action==='early'?'A lighter touch.':
        c.action==='late'||c.action==='broad'?'Letting the sound ring.':n===4?'Try leaving space here.':'';
      say((s.method==='mic'?'Mic on · ':'')+label(q,c.i)+' · '+(c.gap?c.gap+' ms since the last cue. ':'First cue. ')+extra);
    }
  }
  function tick(s){
    if(live()!==s)return;
    if(s.method==='file'&&!s.closing){
      const elapsed=s.ctx.currentTime-s.t0;
      const last=J.clip(Math.floor(elapsed*J.rate),0,s.lead.wave.length);
      if(last-s.cursor>.35*J.rate){
        desk.finish('Playback fell behind. Try a shorter solo recording.');return;
      }
      if(last>s.cursor){
        s.ear.push(s.lead.wave.subarray(s.cursor,last),s.t0+s.cursor/J.rate);
        s.cursor=last;
      }
      if(!s.closing&&elapsed>=s.lead.length+.11){
        // Allow the detector to confirm a final attack at the file edge.
        s.ear.push(new Float32Array(Math.floor(.1*J.rate)),s.t0+s.lead.length);
        if(s.closing)return;
        if(!q&&s.b.cues.length>=2)complete(s);
        else desk.finish('Heard '+s.b.cues.length+' cues. Try a clearer solo line. The previous take is unchanged.');
        return;
      }
    }
    const b=s.b,now=elapsed(s);
    if(!s.closing&&s.method==='mic'&&s.ctx.currentTime-s.heard>2.1){
      desk.finish('Mic signal stopped. Try again or use the pad.');return;
    }
    if(!s.closing&&(now>70000||now-(b.last?.t||0)>10000)){
      if(!q&&b.cues.length>=2)complete(s);
      else desk.finish('Take ended while waiting. Start a new one when ready.');
      return;
    }
    if(!b.last)return;
    if(s.auto!==null&&now>=s.auto){cue(s,s.ctx.currentTime);return}
    if(b.down&&now>=b.last.t+3000)lift(s);
    b.advance(now);emit(s);
    if(s.closing){
      if(!b.pending.length)keep(s);
      if(!b.down&&s.ctx.currentTime>=s.done)complete(s);
    }else if(b.waiting&&!s.rest){
      s.rest=true;
      if(b.down){text('State','Holding');say('Lift when you’re ready.');return}
      text('State','Leaving space');
      say((s.method==='mic'?'Mic on. ':'')+'The next entrance is yours. No new chord or beat until you play.');
    }
  }
  function start(input){
    const s=desk.create('breath');
    fileId++;s.b=new B.Partner(work);s.method=input;s.damp=[];s.sent=0;s.auto=null;s.base=s.ctx.currentTime;
    lock(s);paint(-1);text('Count','0 / '+s.b.line.length);
    if(!acoustic(s)){s.ready=true;s.timer=G.setInterval(()=>tick(s),12)}
    return s;
  }
  function tap(input='taps',key=null){
    try{
      const s=live()||start(input);
      if(!s.b||acoustic(s)||s.closing||s.auto!==null)return;
      cue(s,s.ctx.currentTime,key);
    }catch{if(live())desk.finish();say('Could not start the pad. Try a browser with Web Audio.')}
  }
  $('Key').onchange=()=>{
    home();say(shaping()?'Hold each note with your finger or Space. Lift early to make room.':'Tap once per note. The piano shapes each release.');
  };
  $('Pad').onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||$('Pad').disabled)return;
    if(shaping()&&$('Pad').hasPointerCapture?.(e.pointerId)===false){
      try{$('Pad').setPointerCapture(e.pointerId)}catch{}
    }
    tap('taps',e.pointerId);
  };
  for(const kind of ['pointerup','pointercancel','lostpointercapture']){
    $('Pad').addEventListener(kind,e=>{if(live()?.key===e.pointerId)lift(live())});
  }
  $('Pad').oncontextmenu=e=>{if(shaping())e.preventDefault()};
  $('Pad').onclick=e=>{if(e.detail===0||!G.PointerEvent)tap()};
  $('Return').onclick=()=>{if(!live())tap('return')};
  G.addEventListener('keydown',e=>{
    if(!playing()||document.getElementById('guide').open||$('Pad').disabled)return;
    if((e.target===document.body||e.target===$('Pad'))&&e.code==='Space'){
      e.preventDefault();if(!e.repeat)tap('taps','space');
    }else if(e.repeat&&e.target===$('Pad')&&e.key==='Enter')e.preventDefault();
  });
  G.addEventListener('keyup',e=>{if(e.code==='Space'&&live()?.key==='space')lift(live())});
  G.addEventListener('blur',()=>lift(live()));
  $('Stop').onclick=()=>{
    const s=live();if(!s)return;
    if(s.b&&(!q||s.b.full)&&s.b.cues.length>=2)complete(s);
    else desk.finish(s.b?'Stopped. The previous take is unchanged.':'Playback stopped.');
  };
  $('Mic').onclick=async()=>{
    if(live())return;
    if(!navigator.mediaDevices?.getUserMedia){say('Open the secure page in Safari for mic access, or try the pad.');return}
    let s;
    try{
      s=start('mic');text('State','Permission');text('Tap','Mic request');text('Next','');
      say('Put on headphones, allow mic access and wait for Mic on.');
      const ok=await desk.connectMic(s,(v,rate)=>{
        v.ear=new B.CueEar(rate,quiet=>{
          if(v!==live())return;
          text('State','Mic on');text('Tap',q?'Play '+label(q,0):'Play a beat');
          say('Mic on. '+(quiet?'Quiet room. Listening for softer attacks. ':'')+
            'Play a clear attack for each '+(q?'written note.':'beat.'));
        },t=>cue(v,t));
      });
      if(!ok||live()!==s)return;
      s.base=s.heard=s.ctx.currentTime;s.ready=true;
      text('State','Room check');text('Tap','One moment…');
      say('Keep quiet for a moment while the mic checks the room.');
      s.timer=G.setInterval(()=>tick(s),12);
    }catch{
      if(s&&live()!==s)return;
      if(s)desk.finish();say('Mic unavailable. Check access, or tap instead.');
    }
  };

  $('Recording').onclick=()=>{$('Audio').value='';$('Audio').click()};
  $('Audio').onchange=async()=>{
    const file=$('Audio').files[0];$('Audio').value='';
    if(!file||live()||!playing())return;
    if(!file.size||file.size>12000000){say('Choose a recording up to 12 MB.');return}
    let s;
    try{
      s=start('file');text('State','Recording');text('Tap','Opening…');text('Next','');
      say('Opening the recording locally. The microphone is off.');
      const bytes=await file.arrayBuffer();if(live()!==s)return;
      const decoded=await s.ctx.decodeAudioData(bytes);
      await s.resume;if(live()!==s)return;
      if(!decoded.numberOfChannels||decoded.duration<2||decoded.duration>70){
        desk.finish('Choose a recording between 2 and 70 seconds.');return;
      }
      desk.playFile(s,decoded,(v,rate)=>{v.ear=new B.CueEar(rate,()=>{},t=>cue(v,t))});
      // A recording may start on its first note. Prime with silence only.
      // Never hand even one frame of the recording to the ear before its time.
      s.ear.push(new Float32Array(Math.ceil(.44*J.rate)),s.t0-.44);
      s.base=s.t0;s.ready=true;text('Tap','Listening…');
      say('Playing the file. The partner hears one cue at a time.');
      s.timer=G.setInterval(()=>tick(s),12);
    }catch{
      if(s&&s!==live())return;
      if(s)desk.finish();say('Could not play this file. Try a short WAV or MP3.');
    }
  };

  const name=()=>'Open-Jam-'+work+'-'+$('Choice').value;
  $('Wav').onclick=()=>{
    const both=songs.pair.length<=90;
    desk.save(J.phraseWav(both?songs.pair:songs.live),'audio/wav',name()+(both?'-both':'-follow')+'.wav');
    text('FileMsg',both?'Pulse and Follow prepared as one WAV.':'Follow prepared as one WAV.');
  };
  $('Midi').onclick=()=>{
    desk.save(B.midi(songs.live),'audio/midi',name()+'-follow.mid');
    text('FileMsg','MIDI prepared with the guide and accompaniment on separate tracks.');
  };
  $('Save').onclick=()=>{
    desk.save(JSON.stringify(B.record(chosen,source),null,2),'application/json',name()+'.json');
    text('FileMsg','Timing file prepared. Reopen it here to play both versions.');
  };
  $('Clear').onclick=()=>{
    if(live()||!mine.has(work)||!G.confirm('Forget this part’s take? Files you saved stay on your device.'))return;
    fileId++;mine.delete(work);select('breath');text('FileMsg','Take forgotten.');say('Ready for a new take.');
  };
  $('Load').onclick=()=>{$('File').value='';$('File').click()};
  $('File').onchange=async()=>{
    const f=$('File').files[0];if(!f||live())return;
    const id=++fileId;
    try{
      if(f.size>8192)throw Error();
      const take=B.read(await f.text());
      if(id!==fileId||live()||!playing())return;
      if(mine.has(take.b.work)&&!G.confirm('Replace the previous take for this part in this tab?'))return;
      mine.set(take.b.work,take);setWork(take.b.work,'mine');
      text('FileMsg','Take opened. Listen with Hear both.');
    }catch{if(id===fileId)text('FileMsg','Choose a Breathing room timing file (.json, up to 8 KB). Your take is unchanged.')}
  };
  setWork(work);lock(null);
  return {clearPlayback};
}
J.bindBreath=bindBreath;
})(globalThis);
