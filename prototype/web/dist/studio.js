/* Open Jam. Browser transport. There is no API key, network inference or remote audio. */
(function(G){
'use strict';
const J=G.OpenJam,$=id=>document.getElementById(id),txt=(id,t)=>{$(id).textContent=t};
const opt=J.defaults(),mix=J.setup(),A=G.AudioContext||G.webkitAudioContext;
let active=null,tab='live',take=null,graphic=null,listenTimeout=null;
const playhead=new J.Tap(),kinds={kick:2,snare:1,rim:1,tom:1,hat:0,open:0};
const labels={pocket:'Pocket',hush:'Hush',swing:'Swing',waltz:'Waltz'};
function show(id,v=true){$(id).hidden=!v}
function buttons(id,match){
  for(const b of $(id).querySelectorAll('button'))b.setAttribute('aria-pressed',String(match(b)));
}
function element(parent,kind,css,value){
  const q=document.createElement(kind);if(css)q.className=css;
  if(value!==undefined)q.textContent=value;parent.append(q);return q
}
const line=Array.from({length:57},()=>element($('strip'),'i')),ripple=new Float32Array(line.length);
function water(v,reset=false){
  if(reset)ripple.fill(0);
  else{ripple.copyWithin(0,1);ripple[ripple.length-1]=J.clip(v,0,1)}
  for(let i=0;i<line.length;i++){
    const m=reset?.087+.62*Math.pow(Math.sin((i+3)*Math.PI/14.53),4)*(.74+.26*Math.sin(i*.42))*(.56+.44*Math.cos(i*2.7)):Math.max(.049,ripple[i]);
    line[i].style.height=Math.max(6,100*m)+'%';
  }
}
function meter(v){
  const q=J.clip(Math.round(v*100),0,100);
  $('meter').setAttribute('aria-valuenow',q);$('meter').firstElementChild.style.transform='scaleX('+q/100+')';
}
function drawGrid(n=J.beats(opt)){
  const box=$('score');box.replaceChildren();box.style.setProperty('--beats',n);
  const cells=[],top=[];
  for(let i=0;i<4;i++){
    const row=element(box,'div',['gridline','gridline hat','gridline rim','gridline'][i]);
    element(row,'span','label',['Beat','Hats','Snare','Kick'][i]);
    const a=[];if(i)cells.push(a);
    for(let j=0;j<n;j++){
      const group=element(row,'div',i?'step':'beat');
      for(let b=0;b<2;b++){
        if(i)a.push(element(group,'i','cell'));
        else top.push(element(group,'b',null,b?'&':String(j+1)));
      }
    }
  }
  graphic={cells,top,n};
  forecast();
}
function paintNotes(step,drums){
  for(const a of graphic.cells)a[step]?.classList.remove('hit');
  for(const v of drums)if(v in kinds)graphic.cells[kinds[v]][step]?.classList.add('hit')
}
function forecast(){
  for(let s=0;s<graphic.n*2;s++)paintNotes(s,opt.drums?J.rhythm(s>>1,s%2,0,90,false,0,opt.feel,opt.amount).map(d=>d[0]):[])
}
function pointer(s){
  if(!graphic)return;
  graphic.top.forEach((q,i)=>{
    q.classList.toggle('pulse',i===s);
    if(i%2===0)q.parentElement.classList.toggle('current',Math.floor(s/2)===i/2)
  });
  for(const r of graphic.cells)r.forEach((q,i)=>q.classList.toggle('playing',s===i))
}
function save(bytes,type,name){
  const url=URL.createObjectURL(new Blob([bytes],{type})),a=document.createElement('a');
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove();G.setTimeout(()=>URL.revokeObjectURL(url),60000)
}
function trackEnd(stream){
  if(stream)for(const t of stream.getTracks()){t.onended=null;t.stop()}
}
function group(s){
  const c=s.ctx;
  s.out=c.createGain();s.out.gain.value=Number($('volume').value)*.012;
  const guard=c.createDynamicsCompressor();guard.threshold.value=-9;guard.knee.value=8;
  guard.ratio.value=4;guard.attack.value=.004;guard.release.value=.135;
  s.out.connect(guard);guard.connect(c.destination);
  // Separate the band from the player's file or demo. Only the band takes
  // a break. The input is never connected to either bus.
  s.partner=c.createGain();s.partner.gain.value=1;s.partner.connect(s.out);
  s.playing=[];
  s.sources=new Map();
}
function sound(s,e,delta=0){
  if(active!==s||!e.vol)return;
  const c=s.ctx,patch=s.patch||mix.patch,custom=s.mode!=='duet'&&e.voice==='synth';
  const key=e.voice+'-'+e.n+(custom?'-'+patch.shape+'-'+patch.cut:'');
  if(!s.sources.has(key)){
    const pcm=custom?J.tone(e.n,patch.shape,patch.cut):e.voice==='bass'?J.tone(e.n,'bass',1200):J.source(e.voice,e.n);
    const b=c.createBuffer(1,pcm.length,J.rate);b.getChannelData(0).set(pcm);
    if(s.sources.size>=56)s.sources.delete(s.sources.keys().next().value);
    s.sources.set(key,b)
  }
  const time=Math.max(e.time+delta,c.currentTime+.002),source=c.createBufferSource(),g=c.createGain();
  source.buffer=s.sources.get(key);
  if(e.dur>source.buffer.duration&&(custom||e.voice==='organ')){
    const f=J.freq(e.n);
    source.loop=true;source.loopStart=.56;source.loopEnd=.56+Math.floor(1.75*f)/f;
  }
  const d=source.loop?e.dur:Math.min(e.dur,source.buffer.duration),end=time+d;
  if(custom){
    g.gain.setValueAtTime(0,time);
    for(const [dt,a] of J.envelope(d,patch).slice(1))g.gain.linearRampToValueAtTime(a*e.vol,time+dt);
  }else{
    g.gain.setValueAtTime(e.vol,time);
    g.gain.setValueAtTime(e.vol,Math.max(time,end-J.fade(e)));g.gain.linearRampToValueAtTime(0,end);
  }
  source.connect(g);
  if(c.createStereoPanner){const pan=c.createStereoPanner();pan.pan.value=e.pan;g.connect(pan);pan.connect(s.partner)}
  else g.connect(s.partner);
  source.start(time);source.stop(end+.004);
  if(s.mode==='breath'&&s.b?.down){
    // Touch can release a sounding note, with the same envelope as export.
    return ()=>{
      if(e.dur>=d)return;
      const off=time+e.dur,at=Math.max(c.currentTime,off-J.fade(e));
      g.gain.cancelScheduledValues(at);g.gain.setValueAtTime(e.vol,at);
      g.gain.linearRampToValueAtTime(0,Math.max(at+.004,off));source.stop(Math.max(at+.008,off+.004));
    };
  }
  if(s.clock){
    s.playing=s.playing.filter(x=>x.end>c.currentTime);
    s.playing.push({source,end});
  }
}
function cutAt(s,time){
  const t=Math.max(time,s.ctx.currentTime+.002);
  const gain=s.partner.gain;
  gain.setValueAtTime(1,Math.max(t-.009,s.ctx.currentTime));gain.linearRampToValueAtTime(0,t);
  for(const p of s.playing)if(p.end>t)p.source.stop(t);
  s.playing.length=0;
  // Stop held notes in the exported part at the very same bar line.
  for(let i=take.notes.length-1;i>=0&&take.notes[i].time>time-4;i--){
    const e=take.notes[i];e.dur=Math.min(e.dur,Math.max(0,time-e.time));
  }
}
function explain(m){txt('message',m)}
function create(mode){
  if(active)finish();
  if(!A)throw Error('This browser has no Web Audio. Open the page in a current browser.');
  const s={mode,ctx:new A({latencyHint:'interactive'}),ready:false,queue:[],stamp:0,created:performance.now(),last:0};
  active=s;
  group(s);
  s.resume=Promise.resolve(s.ctx.resume());
  s.resume.catch(()=>{if(active===s)finish('Sound is paused. Tap to start again in your browser.')});
  s.ctx.onstatechange=()=>{
    if(active===s&&s.ready&&['interrupted','suspended','closed'].includes(s.ctx.state))finish('Audio paused. Start again when you are ready.')
  };
  return s;
}
function dropMic(s){
  trackEnd(s.stream);s.stream=null;
}
function finish(reason){
  const s=active;if(!s)return;
  const stoppedAt=s.ctx.currentTime;
  active=null;
  G.clearInterval(s.timer);G.clearTimeout(s.end);G.cancelAnimationFrame(s.frame);
  dropMic(s);
  if(s.node){
    if(s.node.port){s.node.port.onmessage=null;s.node.port.close?.()}
    else s.node.onaudioprocess=null;
    s.node.disconnect();
  }
  s.input?.disconnect();if((s.mode==='file'||s.method==='file')&&s.lead)s.lead.wave.fill(0);
  if(s.ear){s.ear.a.fill(0);s.ear.b?.fill(0);s.ear=null}
  s.ctx.onstatechange=null;
  try{s.out.disconnect();s.ctx.close().catch(()=>{})}catch{}
  if(s.mode==='duet'){duetStop(reason);return}
  if(s.mode==='paper'){workshop.clearPlayback(reason);return}
  if(s.mode==='choir'){choir.clearPlayback(reason);return}
  if(s.mode==='classroom'){room.clearPlayback(reason);return}
  if(s.mode==='breath'){breathing.clearPlayback(reason);return}
  if(s.mode==='listening'){listening.clearPlayback(reason);return}
  if(s.mode==='chord'||s.mode==='key'){configure();return}
  if(take&&s.clock&&take.clock===s.clock){
    take.tempo=s.lastBpm||take.tempo;take.activity=s.lastBusy||0;
    take.end=stoppedAt;take.patch={...mix.patch};
    take.notes=take.notes.filter(e=>e.time<take.end&&e.dur>0);
    for(const e of take.notes)e.dur=Math.min(e.dur,take.end-e.time);
    take.marks=take.marks.filter(m=>m.time<take.end);
    take.opt={...opt};delete take.clock
  }
  G.clearTimeout(listenTimeout);playhead.times=[];txt('taps','4 taps');
  txt('bpm','– –');txt('state','Ready');txt('inputLabel','Mic off');
  meter(0);water(0,true);pointer(-1);drawGrid();updateTake();show('follow',false);
  setRun(null);configure();
  explain(reason||(s.mode==='demo'?'Demo stopped. The guitar will start from the beginning next time.':s.mode==='mic'?'Mic off. Start again when you’re ready.':'Stopped. The next beat is yours.'));
}
function setRun(s){
  const running=!!s;
  show('listen',!running);show('demo',!running);show('stopLive',running);
  if(running)$('stopLive').querySelector('span').textContent=s.study?'Stop beat study':s.mode==='mic'?'Stop listening':s.mode==='demo'?'Stop demo':s.mode==='file'?'Stop recording playback':'Stop';
  $('offbeatStudy').disabled=running;
  show('progress',s?.mode==='demo'||s?.mode==='file');show('chooseFile',!running);
  $('tap').disabled=s?.mode==='demo'||(s?.mode==='file'&&!s.ready);$('runFixed').disabled=$('tap').disabled;
  $('sample').disabled=running;
  show('baton',running);memoryButtons(running);
  if(running)show('jumpTake',false);
  for(const b of $('manual').children)b.disabled=running;
  if(!running||!s.clock)baton(null);
}
function updateTake(){
  const count=take?.notes.length||0,live=!!take?.clock;
  $('saveMidi').disabled=live||!count;$('saveLesson').disabled=live||!count||!J.lesson(take.opt,take.tempo,take.activity);
  $('erase').disabled=live||!count;
  const info=!count?'After a session, save up to five minutes of the partner’s notes. Your microphone audio is never included.':
   live?'Stop to save the partner’s part.':count+' notes from the '+(take.mode==='demo'?'demo accompaniment':'partner')+' · '+Math.round(take.tempo)+' BPM at last pulse.'+(take.trimmed?' Latest five minutes only.':'')+' No microphone audio.';
  txt('takeInfo',info);
  pickBars();
}
function canReplace(){
  return !take?.notes.length||G.confirm('Replace the last take? Cancel to keep it in Score or save the MIDI first.');
}
function begin(s){
  s.ready=true;s.clock=new J.PlayerClock();s.clock.steady=mix.steady;
  s.band=new J.Band(s.clock,opt);s.ensemble=new J.Ensemble();s.batch=0;
  s.lastBpm=0;s.lastBusy=0;s.visual=-1;s.lastUi=-1;
  take={mode:s.mode,clock:s.clock,notes:[],marks:[],trimmed:false};
  updateTake();
  s.timer=G.setInterval(()=>{try{step(s)}catch(e){if(active===s)finish('Audio stopped. Choose a new session to resume.')}},17);
  setRun(s);configure();
}
function setupEar(s,rate){
  s.ear=new J.Ear(rate,{harmonic:listenChords(s),
    sensitivity:s.mode!=='demo'?+$('sens').value/100:1,
    onHit:(t,w)=>{if(active!==s)return;if(s.clock.hit(t,w)){s.ring=1;s.ensemble.hear(t,w)}},
    onHarmony:(c)=>{if(active===s)s.lastChord=c}
  });
}
// Both live desks share the muted input, permission race and fallback.
async function connectMic(s,setup){
  const stream=await navigator.mediaDevices.getUserMedia({video:false,audio:{
     channelCount:1,echoCancellation:false,autoGainControl:false,noiseSuppression:false}});
  if(active!==s){trackEnd(stream);return}
  s.stream=stream;
  for(const t of stream.getTracks())t.onended=()=>{if(active===s)finish('Mic disconnected. Start again when you’re ready.')};
  await s.resume;if(active!==s)return false;
  const c=s.ctx;setup(s,c.sampleRate);
  s.input=c.createMediaStreamSource(stream);
  function chunk(v,t){
    if(active===s&&s.ready&&v.length&&Number.isFinite(t)&&Math.abs(t-c.currentTime)<.55){
      s.heard=c.currentTime;s.ear.push(v,t);
    }
  }
  if(c.audioWorklet&&G.AudioWorkletNode){
    let url;
    try{
      const text=$('embeddedTap')?.textContent;
      url=text?URL.createObjectURL(new Blob([text],{type:'text/javascript'})):null;
      await c.audioWorklet.addModule(url||'capture.js');
      if(active!==s)return false;
      s.node=new G.AudioWorkletNode(c,'openjam-tap',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]});
      s.node.port.onmessage=q=>chunk(q.data.v,q.data.t);
    }catch{if(active!==s)return false}
    finally{if(url)URL.revokeObjectURL(url)}
  }
  if(!s.node&&c.createScriptProcessor){
    s.node=c.createScriptProcessor(1024,1,1);
    s.node.onaudioprocess=q=>{
      q.outputBuffer.getChannelData(0).fill(0);
      chunk(q.inputBuffer.getChannelData(0),c.currentTime-q.inputBuffer.duration);
    };
  }
  if(!s.node)throw Error('This browser cannot analyze the mic. Try tap tempo.');
  if(active!==s)return false;
  // Redundant mute at the destination, even if the processor emitted samples.
  s.silent=c.createGain();s.silent.gain.value=0;
  s.input.connect(s.node);s.node.connect(s.silent);s.silent.connect(c.destination);
  return true;
}
async function listen(){
  if(['chord','key'].includes(active?.mode))finish();
  if(active||!canReplace())return;
  if(!navigator.mediaDevices?.getUserMedia){
    explain('Mic access needs a secure (https) page. Open the hosted copy in Safari, or start with four taps.');return
  }
  let s;
  try{
    s=create('mic');setRun(s);txt('state','Permission');txt('inputLabel','Mic request');
    explain('Allow this page to use your mic. You can stop at any time.');
    if(!await connectMic(s,setupEar)||active!==s)return;
    const c=s.ctx;
    begin(s);s.heard=c.currentTime;txt('inputLabel','Mic on');txt('state','Listening');
    explain('Play four steady strokes, one per beat, then keep going. The drummer waits for a pulse.');
  }catch(e){
    if(s&&active!==s)return;
    const reason=e.name==='NotAllowedError'?'Mic access was blocked. Try opening in Safari, allow the mic, or tap four beats.':
      e.name==='NotFoundError'?'No microphone found. Four taps will start the band.':
      e.name==='Error'?e.message:'Couldn’t open the mic. Check its permissions, or try four taps.';
    if(s)finish(reason);else explain(reason);
  }
}
async function demo(restart=false){
  if(['chord','key'].includes(active?.mode))finish();
  if(active||!restart&&!canReplace())return;
  let s;
  try{
    s=create('demo');setRun(s);$('progress').firstElementChild.style.width='0%';
    txt('state','Tuning');txt('inputLabel','Demo');explain('The Empty Chair · original guitar study. The drummer listens for four strokes.');
    await s.resume;if(active!==s)return;
    s.lead=J.guitarTake(J.beats(opt));s.cursor=0;setupEar(s,J.rate);
    const c=s.ctx,src=c.createBufferSource(),b=c.createBuffer(1,s.lead.wave.length,J.rate);
    b.getChannelData(0).set(s.lead.wave);src.buffer=b;src.connect(s.out);s.t0=c.currentTime+.088;
    src.start(s.t0);begin(s);
  }catch(e){if(s&&active===s)finish('Could not start audio here. Try a full browser.');else if(!s)explain(e.message)}
}
function playFile(s,decoded,setup){
  const c=s.ctx;
  const length=decoded.duration,n=Math.floor(J.rate*length);
  // Convert only a short private analysis copy. Play the original channels.
  const wave=new Float32Array(n),channels=Math.min(2,decoded.numberOfChannels);
  for(let j=0;j<channels;j++){
    const pcm=decoded.getChannelData(j),step=decoded.sampleRate/J.rate;
    for(let i=0;i<n;i++){
      const a=Math.floor(i*step),b=Math.max(a+1,Math.min(pcm.length,Math.floor((i+1)*step)));
      let q=0;for(let z=a;z<b;z++)q+=pcm[z];
      wave[i]+=q/((b-a)*channels);
    }
  }
  s.lead={length,wave};s.cursor=0;setup(s,J.rate);
  const src=c.createBufferSource();src.buffer=decoded;
  const trim=c.createGain();trim.gain.value=.6;src.connect(trim);trim.connect(s.out);
  s.t0=c.currentTime+.11;src.start(s.t0);
}
async function fromFile(file){
  if(['chord','key'].includes(active?.mode))finish();
  if(active)return;
  if(file&&(!file.size||file.size>12000000)){explain('Choose a nonempty audio file up to 12 MB. A short guitar or piano recording is best.');return}
  if(!canReplace())return;
  let s;
  try{
    s=create('file');s.study=!file;setRun(s);txt('state','Opening');txt('inputLabel',s.study?'Beat study':'Local file');
    $('progress').firstElementChild.style.width='0%';explain('Opening the recording in this browser. The mic is off.');
    const c=s.ctx;
    let decoded;
    if(s.study){
      $('live').scrollIntoView({block:'start'});
      const samples=J.offbeatStudy();
      decoded=c.createBuffer(1,samples.length,J.rate);decoded.getChannelData(0).set(samples);
    }else decoded=await c.decodeAudioData(await file.arrayBuffer());
    await s.resume;
    if(active!==s)return;
    if(!decoded.numberOfChannels||decoded.duration>90.001||decoded.duration<2){
      finish('Choose a recording between 2 and 90 seconds long.');return
    }
    playFile(s,decoded,setupEar);begin(s);
  }catch(e){if(active===s)finish('This file could not be played. Try a short MP3 or WAV file.');else if(!s)explain(e.message)}
}
function chordAt(s,t,bar=s.visibleBar||0){
  if(mix.chart.length)return mix.chart[bar%mix.chart.length];
  if(opt.fixed!=null)return opt.fixed;
  if(s.mode==='demo')return s.lead.bars.filter(q=>q.time<=t-s.t0+.058).at(-1)?.c??null;
  return s.ear?.note??null;
}
function step(s){
  if(active!==s||!s.ready)return;
  const now=s.ctx.currentTime;
  if(s.mode==='demo'||s.mode==='file'){
    const elapsed=now-s.t0,last=J.clip(Math.floor(elapsed*J.rate),0,s.lead.wave.length);
    if(last>s.cursor){
      if(last-s.cursor>.43*J.rate)s.cursor=last-Math.round(.19*J.rate);
      s.ear.push(s.lead.wave.subarray(s.cursor,last),s.t0+s.cursor/J.rate);s.cursor=last;
    }
    $('progress').firstElementChild.style.width=100*last/s.lead.wave.length+'%';
    if(elapsed>=s.lead.length){finish(s.study?'Between Two Beats · try the other preference in Remember my setup.':s.mode==='file'?'Playback finished. Only the accompaniment can be saved.':'The Empty Chair · complete. Save the accompaniment below or try it with a different feel.');return}
  }
  if(s.mode==='mic'&&now-s.heard>2.1){finish('The mic stopped delivering sound. Start again, or play with four taps.');return}
  const c=s.clock,adjust=s.mode==='mic'?opt.shift*.001:0;
  const playing=c.tick(now);
  if(playing){
    s.lastBpm=c.bpm;s.lastBusy=c.busy;
    const until=now+.092-Math.min(0,adjust);
    if(c.transfer(s.band,now,until)){
      show('follow',false);txt('taps','4 taps');explain('Following your new pulse.');
    }
    s.band.advance(now,until,(t,bar)=>chordAt(s,t,bar),m=>{
      s.ensemble.play(m,c,opt,mix,s.mode==='fixed');
      if(m.boundary==='open')cutAt(s,m.time+adjust);
      if(m.boundary==='return')s.partner.gain.setValueAtTime(1,m.time+adjust);
      for(const e of m.notes){
        sound(s,e,adjust);take.notes.push({...e,time:e.time+adjust});
      }
      if(!m.off){
        if(s.revision!==c.revision){s.batch++;s.revision=c.revision}
        take.marks.push({time:m.time+adjust,p:m.p,meter:m.meter,bar:m.bar,beat:m.beat,
          batch:s.batch,chord:m.chord,feel:m.meter===3?'waltz':opt.feel==='waltz'?'pocket':opt.feel});
      }
      s.queue.push({...m,time:m.time+adjust});
    });
  }
  while(take.notes.length&&take.notes[0].time<now-300){take.notes.shift();take.trimmed=true}
  while(take.marks.length>1&&take.marks[1].time<now-300)take.marks.shift();
  while(s.queue.length&&s.queue[0].time<=now){
    const m=s.queue.shift();
    if(graphic.n!==m.meter)drawGrid(m.meter);
    if(m.step===0){
      if(m.silent)for(let i=0;i<2*m.meter;i++)paintNotes(i,[]);
      else forecast();
    }
    paintNotes(m.step,m.notes.map(n=>n.voice));pointer(m.step);
    txt('state',m.silent?'Solo · '+(m.beat+1)+' / '+m.meter:m.reply?'Answering':m.cue);
    s.visual=m.time;s.visibleBar=m.bar;s.inRoom=m.silent;
  }
  if(now-s.lastUi<.044)return;
  s.lastUi=now;
  baton(s);
  const level=s.ear?.level||0,sensed=J.clip((Math.log10(level+.00001)+3.65)/3,0,1);
  meter(sensed);water(s.mode==='fixed'?(now-s.visual<.115?.9:.18):.52*sensed+.48*(s.ring||0));
  s.ring=(s.ring||0)*.36;
  txt('bpm',playing?String(Math.round(c.bpm)):'– –');
  if(!playing){
    txt('state',c.h.length?'Finding beat':'Listening');
    if(c.h.length>0&&c.h.length<4)pointer((c.h.length-1)*2);else pointer(-1)
  }
  const chord=chordAt(s,now);
  txt('harmony',s.inRoom?'Your bar':pitched()?J.chordName(chord)||(opt.drums?'Drums only':'Waiting'):'Drums');
  if(s.phase==null||s.phase!==playing){
    s.phase=playing;
    if(!c.manual){
      if(s.mode==='demo')explain(playing?'The Empty Chair · the guitar sets the pace. The keys follow its written harmony.':
        c.total?'The guitar has made room. Listen for the return.':'The Empty Chair · the drummer is listening to the guitar alone.');
      if(s.mode==='file')explain(playing?'Playing with your recording. The keys listen for clear triads.':'Listening to your recording. Tap four beats if the rhythm is hard to hear.');
      if(s.study)explain('Between Two Beats · the guitar shifts after eight strokes. '+(mix.steady?'Keep the old beat.':'Move with me.'));
      if(s.mode==='mic')explain(playing?'Keep playing. More notes make the partner quieter. Rest for a few beats and it will wait.':
        c.total?'Listening for a new pulse. Give four steady beats, or set it with four taps.':'Play four steady strokes, one per beat. Keep going when the drums enter.');
    }
  }
  if(!playing&&s.mode==='mic'&&now-s.stamp>6.3){
    explain('Still listening. Try stronger, evenly spaced strokes, adjust mic sensitivity, or tap four beats.');
    s.stamp=now;
  }
}
function fixed(p,anchor){
  if(active?.mode==='demo')return;
  try{
    if(['chord','key'].includes(active?.mode))finish();
    let s=active;
    if(!s){if(!canReplace())return;s=create('fixed');begin(s);txt('inputLabel','Mic off')}
    if(!s.ready)return;
    const t=s.ctx.currentTime;
    resetBaton(s);s.clock.set(anchor??t,p,true);s.visual=-1;s.phase=true;
    pointer(-1);txt('state','Count in');txt('bpm',Math.round(s.clock.bpm));
    show('follow',s.mode==='mic'||s.mode==='file');txt('taps',Math.round(s.clock.bpm)+' BPM');
    explain(s.mode==='file'?'Tempo pinned for this recording. Choose Follow to match it.':s.mode==='mic'?'Tempo pinned. The microphone stays on for chords. Choose Follow to match your pulse.':'Keeping a steady beat with the microphone off.');
    if(s.mode==='fixed'&&pitched()&&opt.fixed==null&&!mix.chart.length)chooseChord(14);
    step(s)
  }catch(e){if(active)finish(e.message);else explain(e.message)}
}
function tap(){
  if(active?.mode==='demo'||active?.mode==='mic'&&!active.ready)return;
  if(['chord','key'].includes(active?.mode))finish();
  const p=playhead.push(performance.now()/1000);
  $('tap').classList.add('struck');G.setTimeout(()=>$('tap').classList.remove('struck'),100);
  txt('taps',playhead.times.length+' / 4');
  if(p>0)fixed(p);else if(p<0)explain('Try four evenly spaced taps between 52 and 180 BPM.');
  G.clearTimeout(listenTimeout);
  listenTimeout=G.setTimeout(()=>{
    playhead.times=[];txt('taps',active?.clock?.manual?Math.round(active.clock.bpm)+' BPM':'4 taps')
  },1500)
}
function changeFeel(feel){
  if(opt.feel===feel)return;
  const old=J.beats(opt),restart=active?.mode==='demo'&&old!==J.beats({feel});
  if(restart&&!canReplace())return;
  opt.feel=feel;
  configure();
  if(restart){finish();demo(true);return}
  if(!active||!active.clock?.p)drawGrid();else if(graphic.n===J.beats(opt))forecast();
}
function chooseChord(c){
  mix.chart=[];
  opt.fixed=c;$('chord').value=c===null?'auto':String(c);
  configure()
}
function configure(){
  buttons('feels',b=>b.dataset.feel===opt.feel);buttons('figures',b=>+b.dataset.fig===opt.figure);
  $('drums').setAttribute('aria-checked',String(opt.drums));
  txt('scoreState',J.beats(opt)+'/4 · '+labels[opt.feel]);
  const demoMode=active?.mode==='demo',auto=opt.fixed==null,key=opt.keys!=='off';
  const pick=$('chord').querySelector('option');
  pick.textContent=demoMode?'Demo chord chart':'Follow clear triads';
  pick.disabled=active?.mode==='fixed';
  show('keyHelp',!key);show('keyOptions',key);
  txt('chordHelp',auto?demoMode?'The demo supplies written chords. The drummer follows sound.':'The mic can suggest a major or minor chord. The keys rest when it’s unclear.':'This chord holds until you change it. Choose its bass position below.');
  txt('keyStatus',key?(auto?(demoMode?'Chart':'Experimental'):'Held chord'):'Optional');
  txt('bass',['Root in bass','Third in bass','Fifth in bass'][opt.figure]);
  txt('sample',active?.mode==='chord'?'Stop chord':'Hear '+J.chordName(opt.fixed??14));
  if(!active||active.mode==='chord')txt('harmony',key?(opt.fixed==null?'Keys ready':J.chordName(opt.fixed)):'Drums');
  if(active?.ear&&active.ear.harmonic!==listenChords(active))active.ear.setHarmony(listenChords(active));
  ensembleView();
}
function keyboard(name){
  if(active?.mode==='chord')finish();
  $('keys').value=name;opt.keys=name;
  if(name==='off')opt.drums=true;
  else if(active?.mode==='fixed'&&opt.fixed==null)opt.fixed=14;
  $('chord').value=opt.fixed==null?'auto':String(opt.fixed);
  configure();forecast()
}
async function sample(){
  if(active?.mode==='chord'){finish();return}
  if(active||opt.keys==='off')return;
  let s;
  try{
    s=create('chord');configure();
    await s.resume;if(active!==s)return;
    s.ready=true;
    const chord=J.inversion(opt.fixed??14,opt.figure),t=s.ctx.currentTime+.06;
    chord[0]-=12;
    for(let i=0;i<3;i++)sound(s,J.event(opt.keys,chord[i],t+.023*i,1.57,.36));
    s.end=G.setTimeout(()=>{if(active===s){finish();configure()}},1850)
  }catch(e){if(active===s)finish();explain('Try opening in your browser to preview a chord.')}
}
function bindLive(){
  $('offbeatStudy').onclick=()=>fromFile(null);
  $('chooseFile').onclick=()=>$('audioFile').click();
  $('audioFile').onchange=()=>{const f=$('audioFile').files[0];$('audioFile').value='';if(f)fromFile(f)};
  $('listen').onclick=listen;$('demo').onclick=()=>demo();$('stopLive').onclick=()=>finish();
  $('tap').onclick=tap;$('runFixed').onclick=()=>fixed(60/Number($('startTempo').value));
  $('follow').onclick=()=>{
    if(!active||!['mic','file'].includes(active.mode)||!active.clock)return;
    active.clock.reset();resetBaton(active);active.band=new J.Band(active.clock,opt);
    show('follow',false);txt('taps','4 taps');playhead.times=[];active.phase=null;active.stamp=active.ctx.currentTime;
    explain('Following again. Play four steady strokes.');
  };
  for(const e of $('feels').querySelectorAll('button'))e.onclick=()=>changeFeel(e.dataset.feel);
  $('drums').onclick=()=>{
    opt.drums=!opt.drums;
    if(!opt.drums&&opt.keys==='off'){
      keyboard('piano');
      if(!active||active.mode==='mic')explain('Piano alone. Choose a held chord, or play a clear triad into the microphone.')
    }
    configure();forecast()
  };
  $('keys').onchange=()=>keyboard($('keys').value);
  $('enableKeys').onclick=()=>keyboard('piano');
  for(let i=0;i<24;i++)element($('chord'),'option','',J.chordName(i)+' · hold').value=i;
  $('chord').onchange=()=>{if(active?.mode==='chord')finish();chooseChord($('chord').value==='auto'?null:+$('chord').value)};
  for(const e of $('figures').querySelectorAll('button'))e.onclick=()=>{
    const again=active?.mode==='chord';if(again)finish();
    opt.figure=+e.dataset.fig;configure();if(again)sample()
  };
  $('sample').onclick=sample;
  $('amount').oninput=()=>{opt.amount=+$('amount').value/100;txt('amountOut',$('amount').value+'%');forecast()};
  $('sens').oninput=()=>{txt('sensOut',$('sens').value+'%');if(active&&['mic','file'].includes(active.mode)&&active.ear)active.ear.sensitivity=+$('sens').value/100};
  $('volume').oninput=()=>{txt('volumeOut',$('volume').value+'%');if(active)active.out.gain.setTargetAtTime(+$('volume').value*.012,active.ctx.currentTime,.025)};
  $('offset').oninput=()=>{opt.shift=+$('offset').value;txt('offsetOut',opt.shift+' ms')};
  $('startTempo').oninput=()=>txt('fixedOut',$('startTempo').value+' BPM');
  $('saveMidi').onclick=()=>{
    if(!take?.notes.length||take.clock)return;
    const start=Math.max(take.end-300,Math.min(take.notes[0].time,take.marks[0]?.time??Infinity));
    const bytes=J.midi(take.notes,take.marks,'Open Jam',{start,end:take.end});
    save(bytes,'audio/midi','Open-Jam-partner.mid')
  };
  $('saveLesson').onclick=()=>{
    if(!take||take.clock)return;
    const doc=J.lesson(take.opt,take.tempo,take.activity);if(doc)save(JSON.stringify(doc,null,2)+'\n','application/json','Open-Jam-Maestro.json')
  };
  $('erase').onclick=()=>{if(!take?.clock){take=null;updateTake();txt('takeInfo','Cleared. No take is in memory.')}};
}
let scene=0,duetSong=null,reveal=false;
let readings={upper:0,lower:0},mine={};
function openScene(){return J.scenes[scene]}
function poet(role){return mine[role]||openScene()[role][readings[role]]}
function roll(song){
  const box=$('roll');box.replaceChildren();
  function rect(x,y,w,h,fill,r=0){
    const q=document.createElementNS('http://www.w3.org/2000/svg','rect');
    for(const [k,v]of Object.entries({x,y,width:w,height:h,fill,rx:r}))q.setAttribute(k,v);
    box.append(q)
  }
  for(let bar=0;bar<8;bar++)rect(bar*90,0,bar===4?2:1,154,bar===4?'#c9c9c6':'#454643');
  for(let i=0;i<4;i++)rect(0,19+i*36,720,.75,'#3c3d39');
  for(const e of song.events){
    const x=e.time/song.p*22.5;
    rect(x,6+(84-e.n)*2.61,Math.max(2,e.dur/song.p*22.5-1.2),e.lane==='Bass'?4.3:5.2,
      {Soprano:'#ffffff',Alto:'#9d9e9a',Tenor:'#f4f4ef',Bass:'#a9aba5'}[e.lane],1.6)
  }
}
function repaint(){
  if(active?.mode==='duet')finish();
  const item=openScene();txt('setting',item.scene);
  const reset=!mine.upper&&!mine.lower;
  $('houseScore').setAttribute('aria-pressed',String(reset&&!readings.upper&&!readings.lower));
  $('audition').setAttribute('aria-pressed',String(reset&&readings.upper===1&&readings.lower===openScene().lower.length-1));
  $('matched').setAttribute('aria-pressed',String(reset&&readings.upper===1&&readings.lower===1));
  buttons('scenes',b=>+b.dataset.i===scene);
  $('authors').replaceChildren();
  for(const [role,person] of [['upper','Melopoeta'],['lower','Melopoeus']]){
    const a=poet(role),target=$(role);
    target.replaceChildren();
    for(let i=0;i<2;i++){
      if(i)target.append(document.createElement('br'));
      element(target,'span','',a.lines[i])
    }
    const other=role==='upper'?'lower':'upper';
    txt(role+'Cue','To the '+other+' voice · '+a.gesture);
    const nav=$(role==='upper'?'changeUpper':'changeLower');
    nav.textContent=mine[role]?'Use readings':'Next reading';
    nav.disabled=item[role].length<2&&!mine[role];
    nav.setAttribute('aria-label','Change '+person+' reading');
    element($('authors'),'p','',person+' · '+a.by+'. '+a.note)
  }
  $('who').setAttribute('aria-pressed',String(reveal));txt('who',reveal?'Hide voices':'Reveal voices');show('authors',reveal);
  duetSong=J.setPoem(poet('upper'),poet('lower'));roll(duetSong);
  txt('duetMsg','Instrumental. The upper and lower voices play together. In bar five their cues cross.');
}
function duetStop(msg){
  $('hearDuet').querySelector('use').setAttribute('href','#play');
  $('hearDuet').querySelector('span').textContent='Hear the duet';show('needle',false);
  for(const el of document.querySelectorAll('.verse span'))el.classList.remove('active');
  txt('duetMsg',msg||'Try changing just one reading. Listen again for what happens to the other part.')
}
async function playDuet(){
  if(active){finish();return}
  let s;
  try{
    s=create('duet');await s.resume;
    if(active!==s)return;
    s.ready=true;
    const song=duetSong;
    $('hearDuet').querySelector('use').setAttribute('href','#stop');
    $('hearDuet').querySelector('span').textContent='Stop duet';show('needle');
    for(const n of song.events)J.source(n.voice,n.n);
    s.t0=s.ctx.currentTime+.083;
    for(const e of song.events)sound(s,e,s.t0);
    let last=-1;
    function frame(){
      if(active!==s)return;
      const t=Math.max(0,s.ctx.currentTime-s.t0),pct=J.clip(t/song.p/32,0,1);
      $('needle').style.left=pct*100+'%';
      const i=Math.floor(pct*4);
      if(i!==last&&i<4){
        last=i;
        for(const id of ['upper','lower'])$(id).querySelectorAll('span').forEach((v,j)=>v.classList.toggle('active',j===i%2));
        txt('duetMsg',i>=2?'Cues crossed. The upper voice receives “'+poet('lower').gesture+'” and the lower voice receives “'+poet('upper').gesture+'”.':'First statement · upper and lower parts together.')
      }
      if(t>=song.length){finish('Eight bars complete. Change one reading and listen for the difference.');return}
      s.frame=G.requestAnimationFrame(frame);
    }frame()
  }catch(e){if(active===s)finish();txt('duetMsg','Audio could not start. Try opening the page in a full browser.')}
}
function exchange(){
  let pending=null,rev=0;
  function clear(msg=''){
    rev++;pending=null;
    $('previewText').replaceChildren();show('received',false);txt('exchangeMsg',msg)
  }
  $('offer').onclick=()=>{
    try{
      const q=J.shareScore(openScene().key,$('seats').value,poet);
      save(q,'application/json','Open-Jam-'+openScene().key+'-'+$('seats').value+'.json');
      clear('The score is ready to save. You can send the file to a partner.')
    }catch(e){clear('Try two plain lines per part, each up to 105 characters.')}
  };
  $('receive').onclick=()=>{$('scoreFile').click()};
  $('scoreFile').onchange=async()=>{
    const f=$('scoreFile').files[0];$('scoreFile').value='';
    if(!f)return;
    clear();const v=rev;
    try{
      if(f.size>4096)throw Error();
      const raw=await f.text();
      if(v!==rev||tab!=='duet')return;
      const q=J.parseScore(raw),sceneItem=J.scenes.find(a=>a.key===q.scene);
      const area=$('previewText');
      element(area,'p','',sceneItem.scene);
      for(const [k,a]of Object.entries(q.parts)){
        element(area,'p','',(k==='upper'?'Melopoeta':'Melopoeus')+' · '+a.gesture);
        for(const ln of a.lines)element(area,'div','',ln)
      }
      if(Object.keys(q.parts).length===1)element(area,'p','','An open chair keeps its current reading in the same scene. In another scene it starts with the house score.');
      pending=q;txt('exchangeMsg','Read the incoming score. Accepting replaces the parts shown below.');show('received')
    }catch(e){if(v===rev)clear('That file could not be read. Choose a small Open Jam score (.json).')}
  };
  $('decline').onclick=()=>clear('Current duet kept.');
  $('accept').onclick=()=>{
    if(!pending)return;
    const target=J.scenes.findIndex(s=>s.key===pending.scene);
    if(target!==scene){
      scene=target;mine={};readings={upper:0,lower:0};$('first').value=$('second').value=''
    }
    for(const [role,part] of Object.entries(pending.parts)){
      mine[role]={...part,by:'Guest score',note:'Received as text. Authorship is unverified.'};
      $('ownRole').value=role==='upper'?'lower':'upper';
    }
    clear('Score in place. Hear the duet or choose Join as a poet.');repaint();
    $('setting').scrollIntoView({block:'center'})
  };
  $('exchange').addEventListener('toggle',()=>{if(!$('exchange').open)clear()})
}

function bindDuet(){
  exchange();
  $('houseScore').onclick=()=>{readings={upper:0,lower:0};mine={};repaint()};
  $('audition').onclick=()=>{readings={upper:1,lower:openScene().lower.length-1};mine={};repaint()};
  $('matched').onclick=()=>{readings={upper:1,lower:1};mine={};repaint()};
  for(const b of $('scenes').querySelectorAll('button'))b.onclick=()=>{
    scene=+b.dataset.i;readings={upper:0,lower:0};mine={};$('first').value=$('second').value='';repaint()
  };
  for(const [id,role]of [['changeUpper','upper'],['changeLower','lower']])$(id).onclick=()=>{
    if(!mine[role])readings[role]=(readings[role]+1)%openScene()[role].length;
    delete mine[role];repaint()
  };
  $('hearDuet').onclick=playDuet;
  $('who').onclick=()=>{
    reveal=!reveal;show('authors',reveal);txt('who',reveal?'Hide voices':'Reveal voices');$('who').setAttribute('aria-pressed',String(reveal))
  };
  $('duetMidi').onclick=()=>save(J.midi(duetSong.events,duetSong.marks,'Open Jam / '+openScene().key),'audio/midi','Two-voices-'+openScene().key+'.mid');
  $('duetPage').onclick=()=>workshop.receive(J.fromDuet(duetSong),'Two voices','Eight bars from the poets. Only the music crossed over. Add your own line.');
  $('place').onclick=()=>{
    const lines=[$('first').value.trim(),$('second').value.trim()];
    const role=$('ownRole').value,limit=role==='upper'?10:20;
    for(const [i,id]of ['first','second'].entries()){
      const ok=lines[i].length&&lines[i].split(/\s+/).length<=limit;
      $(id).setCustomValidity(ok?'':'Write one to '+limit+' words for this voice.');
      if(!ok){$(id).reportValidity();return}
    }
    mine[role]={lines,gesture:$('gesture').value,by:'You',note:'Written on this device.'};repaint();
    $('own').open=false;$(role).scrollIntoView({block:'center'})
  };
  $('resetPoem').onclick=()=>{mine={};readings={upper:0,lower:0};$('first').value=$('second').value='';repaint()};
}
function goto(which){
  if(tab===which)return;
  if(active)finish();
  if(tab==='classroom')room.leave();
  tab=which;
  for(const [id,v]of [['live','navLive'],['page','navPage'],['duet','navDuet']]){
    show(id,id===which);$(v).setAttribute('aria-pressed',String(id===which))
  }
  const writing=tab==='page'||tab==='choir'||tab==='classroom'||tab==='listening'||tab==='breath';
  show('scoreBook',writing);show('choir',tab==='choir');
  $('navPage').setAttribute('aria-pressed',String(writing));
  $('freeDesk').setAttribute('aria-pressed',String(tab==='page'));
  $('choraleDesk').setAttribute('aria-pressed',String(tab==='choir'));
  show('classroom',tab==='classroom');
  $('classDesk').setAttribute('aria-pressed',String(tab==='classroom'));
  show('asIf',tab==='listening');
  show('breath',tab==='breath');
  $('listenDesk').setAttribute('aria-pressed',String(tab==='listening'||tab==='breath'));
  if(tab==='classroom')room.show();
  if(tab==='choir')choir.show();
  if(tab==='duet')repaint()
}
$('navLive').onclick=()=>goto('live');$('navDuet').onclick=()=>goto('duet');
$('navPage').onclick=$('freeDesk').onclick=()=>goto('page');
$('choraleDesk').onclick=$('chLibrary').onclick=()=>{
  goto('choir');$('scoreBook').scrollIntoView({block:'start'});
};
$('help').onclick=()=>{if($('guide').showModal)$('guide').showModal();else $('guide').setAttribute('open','')};
$('close').onclick=()=>{if($('guide').close)$('guide').close();else $('guide').removeAttribute('open')};
function hide(){if(active)finish('Paused because the page was hidden. Start again when you are ready.')}
document.addEventListener('visibilitychange',()=>{if(document.hidden)hide()});
G.addEventListener('pagehide',hide);
G.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('guide').open&&active)finish();
  if(e.code==='Space'&&!e.repeat&&e.target===document.body&&tab==='live'&&!$('guide').open&&!$('tap').disabled){e.preventDefault();tap()}
});
const workshop=J.bindWorkshop({create,active:()=>active,go:goto,finish,sound,save,opt,mix});
function study(q,i,reference){
  if(q)room.pick(q,i,reference);
  goto('classroom');$('scoreBook').scrollIntoView({block:'start'});
}
const choir=J.bindChoir({create,active:()=>active,finish,sound,save,workshop,study});
const room=J.bindClassroom({create,active:()=>active,finish,sound,save,choir,
  write(q,i){
    goto('choir');choir.write(q,i);
    $('scoreBook').scrollIntoView({block:'start'});
  }
});
$('classDesk').onclick=$('classEntry').onclick=()=>study();
const listening=J.bindListening({create,active:()=>active,finish,sound,save,study});
const breathing=J.bindBreath({create,active:()=>active,finish,sound,save,connectMic,dropMic,playFile,
  share(taps){if(listening.receive(taps)){goto('listening');$('scoreBook').scrollIntoView({block:'start'})}}
});
$('listenDesk').onclick=$('brBack').onclick=()=>goto('listening');
$('brLaunch').onclick=$('brLive').onclick=()=>{
  goto('breath');$('scoreBook').scrollIntoView({block:'start'});
};
const {baton,resetBaton,ensembleView,pickBars,memoryButtons}=J.bindLiveDesk({
  create,active:()=>active,getTake:()=>take,finish,sound,save,opt,mix,keyboard,configure,
  drawGrid,forecast,explain,workshop,show,txt
});
function pitched(){return opt.keys!=='off'||mix.bass!=='off'||mix.answer!=='off'}
function listenChords(s){return ['mic','file'].includes(s.mode)&&pitched()&&opt.fixed==null&&!mix.chart.length}
bindLive();bindDuet();drawGrid();water(0,true);configure();updateTake();
const listeningLink=()=>{
  if(['#listen','#as-if','#eva'].includes(G.location.hash))goto('listening');
  if(G.location.hash==='#phrasing')goto('breath');
};
listeningLink();G.addEventListener('hashchange',listeningLink);
if(G.location.hash==='#score')goto('page');
if(['#classroom','#together','#teach','#one-note','#ear-lesson','#sing'].includes(G.location.hash))goto('classroom');
if(['#chorale','#bwv269','#bwv347','#figures','#same-tune'].includes(G.location.hash))goto('choir');
if(G.location.hash==='#invitation'||G.location.hash==='#reply'){
  goto('page');workshop.invitation(G.location.hash==='#reply');
}
if(['#voices','#glass','#chair'].includes(G.location.hash))goto('duet');
if(G.location.hash==='#chair')$('audition').click();
if(G.location.hash==='#glass'){scene=2;$('matched').click()}
})(globalThis);
