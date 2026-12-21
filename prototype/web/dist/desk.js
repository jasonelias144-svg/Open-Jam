/* Jam controls. The stage never reads from disk while following a player.
   A stored setup is a choice the player can see and recall, not model training. */
(function(G){
'use strict';
const J=G.OpenJam,$=id=>document.getElementById(id);
const presetKey='open-jam:setup:1';
function bindLiveDesk(d){
  const {opt,mix,txt,show,active,configure,forecast}=d;
  const press=(el,b)=>{
    const t=String(b);if(el.getAttribute('aria-pressed')!==t)el.setAttribute('aria-pressed',t);
  };
  function baton(s){
    const c=s?.clock,has=!!c?.p,held=!!c?.holding,waiting=!!c?.returning;
    $('hold').disabled=!has;
    $('flow').disabled=!c||s.mode==='fixed';
    $('makeRoom').disabled=!has||!!s?.inRoom||c?.room==='open';
    press($('flow'),!held);press($('hold'),held);
    if($('flow').textContent!==(waiting?'Seeking…':'Follow'))txt('flow',waiting?'Seeking…':'Follow');
    press($('makeRoom'),!!c&&(c.room!=='off'||!!s.inRoom));
    const label=s?.inRoom?'Your bar':c?.room==='armed'?'Cancel break':'Make room';
    if($('makeRoom').textContent!==label)txt('makeRoom',label);
    const hint=!has?'Waiting for four steady beats.':s.inRoom?'Keep playing. The band comes back on one.':
      c.room==='armed'?'Next bar is yours. Tap again to cancel.':
      waiting?(c.returning.p?'New pulse heard. Joining at the bar line.':'Keeping time while I listen for a new beat.'):
      held?(s.mode==='fixed'?'Steady clock. Make room gives you one bar.':'Steady through rests. Follow brings me back to you.'):
      'Hold locks this pulse. Make room leaves a bar for you.';
    if($('batonHint').textContent!==hint)txt('batonHint',hint);
  }
  function resetBaton(s){
    s.queue.length=0;s.inRoom=false;s.visibleBar=0;s.ensemble=new J.Ensemble();
    const gain=s.partner.gain,t=s.ctx.currentTime;
    gain.cancelScheduledValues?.(t);gain.setValueAtTime(1,t);
    for(const p of s.playing)if(p.end>t)p.source.stop(t+.005);
    s.playing.length=0;
    const take=d.getTake();
    if(take){
      take.notes=take.notes.filter(e=>e.time<t);
      for(const e of take.notes)if(e.time+e.dur>t)e.dur=t-e.time;
      take.marks=take.marks.filter(m=>m.time<t);
    }
    s.batch++;
  }
  $('hold').onclick=()=>{
    const s=active();if(s?.clock?.hold()){
      baton(s);d.explain('Holding this beat. Leave as much space as you like.');
    }
  };
  $('flow').onclick=()=>{
    const s=active();if(!s?.clock||s.mode==='fixed')return;
    if(!s.clock.holding){d.explain('Following you. Hold keeps the current beat through pauses.');return}
    s.clock.follow();baton(s);d.explain('Play four steady strokes. I’ll meet you on a new downbeat.');
  };
  $('makeRoom').onclick=()=>{
    const s=active();if(s?.clock?.makeRoom())baton(s);
  };
  const instruments={synth:'Synth',piano:'Piano',organ:'Organ',harpsichord:'Harpsichord'};
  function ensembleView(){
    $('low').value=mix.bass;$('respond').value=mix.answer;
    const names=[];
    if(opt.drums)names.push('Drums');
    if(mix.bass!=='off')names.push('Bass');
    if(opt.keys!=='off')names.push(instruments[opt.keys]);
    if(mix.answer!=='off')names.push(instruments[mix.answer]+' reply');
    txt('players',names.join(' · '));
    const style=opt.drums&&names.length===1?'drummer':opt.drums&&opt.keys==='piano'&&mix.bass==='root'&&
      mix.answer==='off'?'trio':opt.drums&&opt.keys==='piano'&&mix.bass==='walk'&&mix.answer==='synth'?'quartet':'';
    for(const b of $('presets').children)press(b,b.dataset.band===style);
    $('policy').value=mix.steady?'steady':'shift';
    const chart=mix.chart.length;
    show('clearChart',!!chart);
    txt('chartCount',chart?chart+(chart===1?' bar':' bars'):'Off');
    if(chart){
      txt('keyStatus','Chart · '+chart);
      txt('chordHelp','Playing your chart. Choose a chord here to replace it.');
      $('chord').value='chart';
      if(!active())txt('harmony',J.chordName(mix.chart[0])||'Rest');
    }
    if(!chart&&$('changesHelp').textContent.startsWith('Playing '))txt('changesHelp','Chart off. One chord per bar, up to 16.');
    if(!active()&&opt.keys==='off'&&mix.bass!=='off'&&!chart)txt('harmony',J.chordName(opt.fixed)||'Bass ready');
  }
  function update(){
    const s=active();
    if(s?.mode==='fixed'&&opt.fixed==null&&!mix.chart.length&&
      (mix.bass!=='off'||mix.answer!=='off'||opt.keys!=='off')){
      opt.fixed=14;$('chord').value=String(opt.fixed);
    }
    configure();forecast();
  }
  for(const b of $('presets').children)b.onclick=()=>{
    const preset=b.dataset.band;
    mix.bass=preset==='quartet'?'walk':preset==='trio'?'root':'off';
    mix.answer=preset==='quartet'?'synth':'off';
    opt.drums=true;d.keyboard(preset==='drummer'?'off':'piano');
    if(!active())d.explain(preset==='drummer'?'One drummer. Try the demo or play four steady strokes.':
      preset==='quartet'?'Bass, drums, piano and a synth reply. Try the demo to hear them together.':
      'Piano and bass join the drums when a chord is clear. Try the demo.');
  };
  $('low').onchange=()=>{mix.bass=$('low').value;update()};
  $('respond').onchange=()=>{mix.answer=$('respond').value;update()};
  const chartOption=new Option('Your chart','chart');chartOption.disabled=true;chartOption.hidden=true;
  $('chord').add(chartOption);
  function applyChart(){
    try{
      const chart=J.readChart($('changes').value);mix.chart=chart;opt.fixed=null;
      if(mix.bass==='off'&&opt.keys==='off'&&mix.answer==='off')d.keyboard('piano');
      update();txt('changesHelp','Playing '+chart.map(c=>J.chordName(c)||'–').join(' · ')+'. One chord per bar.');
    }catch(e){txt('changesHelp',e.message+' The previous harmony is unchanged.')}
  }
  $('useChart').onclick=applyChart;
  $('blues').onclick=()=>{$('changes').value='A A A A | D D A A | E D A E';applyChart()};
  $('clearChart').onclick=()=>{
    mix.chart=[];$('chord').value='auto';update();txt('changesHelp','Chart off. Choose a held chord or follow the player.');
  };
  const params=['cut','attack','decay','sustain','release'];
  function patchControls(){
    $('shape').value=mix.patch.shape;
    for(const id of params){
      $(id).value=mix.patch[id];
      txt(id+'Out',mix.patch[id]+(id==='sustain'?'%':id==='cut'?' Hz':' ms'));
    }
  }
  for(const id of params)$(id).oninput=()=>{mix.patch[id]=+$(id).value;patchControls()};
  $('shape').onchange=()=>mix.patch.shape=$('shape').value;
  $('pluck').onclick=()=>{mix.patch={shape:'triangle',cut:4450,attack:0,decay:94,sustain:18,release:14};patchControls()};
  $('sustainPatch').onclick=()=>{mix.patch={shape:'saw',cut:1100,attack:330,decay:190,sustain:75,release:380};patchControls()};
  $('playSynth').onclick=()=>{d.keyboard('synth');txt('synthHint','The keyboard player now uses this sound.')};
  patchControls();
  for(const n of [60,62,64,65,67,69,71,72]){
    const el=document.createElement('button');
    el.textContent=J.names[n%12];el.setAttribute('aria-label','Play '+el.textContent+(n===72?'5':'4'));
    $('manual').append(el);
    el.onclick=async()=>{
      if(active()&&!['chord','key'].includes(active().mode))return;
      let s;
      try{
        if(active()?.mode==='chord')d.finish();
        s=active()||d.create('key');
        G.clearTimeout(s.end);
        await s.resume;if(active()!==s)return;
        s.ready=true;
        d.sound(s,J.event('synth',n,s.ctx.currentTime+.02,1.21,.58));
        s.end=G.setTimeout(()=>{if(active()===s)d.finish()},1350);
      }catch{
        if(s&&active()===s)d.finish();
        txt('synthHint','Couldn’t start audio in this browser.');
      }
    };
  }
  // Player-controlled local memory. Recall has a separate undo snapshot. No
  // inference or storage access takes place in the audio or beat callbacks.
  let savedSetup=null,previous=null;
  function describe(q){
    return q.feel+' · '+q.tempo+' BPM · '+(q.drums?'drums':'no drums')+' · keys '+q.keys+
      ' · bass '+q.mix.bass+' · reply '+q.mix.answer+' · '+(q.mix.steady?'keep the beat':'follow shifts')+
      (q.mix.chart.length?' · '+q.mix.chart.length+' chart bars':'');
  }
  function settings(){
    const {feel,drums,keys,amount,figure,fixed}=opt;
    return J.readSetup(JSON.stringify({format:'open-jam-setup-1',feel,drums,keys,amount,figure,fixed,tempo:+$('startTempo').value,mix}));
  }
  function memoryButtons(running=!!active()?.clock){
    $('recall').disabled=running||!savedSetup;
    $('undoRecall').disabled=running||!previous;
    $('forget').disabled=!savedSetup;
  }
  function restore(q){
    if(active()?.clock)return;
    if(active())d.finish();
    const {feel,drums,keys,amount,figure,fixed,tempo}=q;
    Object.assign(opt,{feel,drums,keys,amount,figure,fixed});
    Object.assign(mix,JSON.parse(JSON.stringify(q.mix)));
    $('keys').value=keys;$('chord').value=fixed==null?'auto':String(fixed);
    $('startTempo').value=tempo;$('amount').value=Math.round(amount*100);
    $('startTempo').oninput();$('amount').oninput();
    $('changes').value=mix.chart.length?mix.chart.map(c=>J.chordName(c)||'-').join(' '):'C Am F G';
    txt('changesHelp',mix.chart.length?'Your saved chart is playing.':'Chart off. One chord per bar, up to 16.');
    patchControls();configure();d.drawGrid();memoryButtons();
  }
  function memoryAction(f){
    try{f()}catch{txt('memoryHint','The browser couldn’t use local storage. You can still play without saving.')}
  }
  $('policy').onchange=()=>{mix.steady=$('policy').value==='steady';if(active()?.clock)active().clock.steady=mix.steady};
  $('remember').onclick=()=>memoryAction(()=>{
    const q=settings();
    if(savedSetup&&!G.confirm('Replace the remembered setup on this device?'))return;
    G.localStorage.setItem(presetKey,JSON.stringify(q));
    savedSetup=q;txt('memoryHint','Saved · '+describe(q));memoryButtons();
  });
  $('recall').onclick=()=>{
    if(!savedSetup||active()?.clock)return;
    previous=settings();restore(savedSetup);
    txt('memoryHint','Recalled · '+describe(savedSetup));
  };
  $('undoRecall').onclick=()=>{
    if(!previous||active()?.clock)return;
    const q=previous;previous=null;restore(q);txt('memoryHint','Restored the setup from before recall.');
  };
  $('forget').onclick=()=>memoryAction(()=>{
    G.localStorage.removeItem(presetKey);savedSetup=previous=null;
    memoryButtons();txt('memoryHint','Forgotten. The current controls keep their positions.');
  });
  memoryAction(()=>{
    const raw=G.localStorage.getItem(presetKey);
    if(!raw)return;
    try{
      savedSetup=J.readSetup(raw);memoryButtons();txt('memoryHint','Available · '+describe(savedSetup));
    }catch{txt('memoryHint','This setup cannot be recalled. Forget it to remove it.');$('forget').disabled=false}
  });
  function setLength(){
    const n=+$('ending').value,old=+$('howMany').value;
    const box=$('howMany');box.replaceChildren();
    for(let i=1;i<=Math.min(n,16);i++)box.add(new Option(i+(i===1?' bar':' bars'),i));
    box.value=Math.min(old||4,n);
  }
  function pickBars(){
    const all=J.complete(d.getTake()),n=all.length;
    show('phrasePick',n>0);show('jumpTake',n>0);txt('keepHint','');
    const box=$('ending');box.replaceChildren();
    if(!n)return;
    for(let i=n;i>=1;i--)box.add(new Option(i===n?'Last full bar ('+i+')':'Bar '+i,i));
    setLength();
  }
  $('ending').onchange=setLength;
  $('jumpTake').onclick=()=>{
    $('take').open=true;
    $('take').scrollIntoView({block:'center'});
    $('howMany').focus({preventScroll:true});
  };
  $('keep').onclick=()=>{
    try{
      const a=d.getTake(),skip=J.complete(a).length-+$('ending').value;
      d.workshop.receive(J.keep(a,+$('howMany').value,skip));
    }catch(e){txt('keepHint',e.message)}
  };
  return {baton,resetBaton,ensembleView,pickBars,memoryButtons};
}
Object.assign(J,{bindLiveDesk});
})(globalThis);
