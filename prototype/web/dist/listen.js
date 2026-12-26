/* The listening desk shares the studio's single transport. No recordings,
   automatic storage or calls to the live tracker. */
(function(G){
'use strict';
const J=G.OpenJam,L=J.listening,$=id=>document.getElementById('lf'+id);
const text=(id,value)=>{$(id).textContent=value};
const show=(id,on)=>{$(id).hidden=!on};
const press=(node,on)=>node.setAttribute('aria-pressed',String(on));
const letter=key=>key.slice(-1);
const seconds=t=>t.toFixed(2)+' s';
const title=key=>key==='solo'?'Melody':(key.startsWith('sing')?'Sing with ':'Partner ')+letter(key);
const names={steady:'keeps the pulse',follow:'moves with the melody'};
const activeRole=role=>role==='hear'?'Listening':'Singing';
function button(parent,label,action){
  const b=document.createElement('button');b.textContent=label;b.onclick=action;
  parent.append(b);return b;
}
function bindListening(desk){
  let book=L.fresh(),index=0,role='hear',sheet,p,light,position=-1,revision=0,fileId=0;
  let heard=new Set();
  const playing=()=>desk.active()?.mode==='listening'?desk.active():null;
  const stop=()=>{if(playing())desk.finish()};
  function controls(){
    for(const k of ['A','B'])$(k).setAttribute('aria-label',($(k).querySelector('span').textContent==='Stop'?
      'Stop ':'Play ')+title(role+k));
  }
  const say=msg=>text('Status',msg);
  const seen=slot=>index+role+slot;
  const tested=()=>heard.has(seen('A'))&&heard.has(seen('B'));
  const remembered=()=>L.partner(sheet,'A')===book.memory[role]?'A':'B';
  function highlight(i){
    if(position!==i){position=i;light(i)}
  }
  function choices(){
    const pick=sheet.answer[role];
    for(const b of $('Votes').children){
      press(b,b.textContent===pick);
      b.disabled=!tested();
    }
    $('Teach').disabled=!tested()||!['A','B'].includes(pick);
    show('Recall',!!book.memory[role]);
    text('What',activeRole(role)+' · '+(sheet.revealed&&book.memory[role]?
      'Your partner '+names[book.memory[role]]+'.':'Your choice carries across phrases.'));
    const roles=L.roles.filter(k=>book.memory[k]).map(activeRole);
    text('Summary',roles.length?'Taught in this book · '+roles.join(' and ')+'.':'No partner has been taught yet.');
  }
  function advice(){
    say(!tested()?'Hear both takes in full to choose. You can also pass.':
      ['A','B'].includes(sheet.answer[role])?'Teach this timing to try it on the other phrase.':
      sheet.answer[role]?'Your answer is in the book. The partner is unchanged.':'A choice is optional.');
  }
  function reveal(){
    bass();
    const on=sheet.revealed;
    $('Reveal').setAttribute('aria-expanded',String(on));text('Reveal',on?'Hide timing':'Show timing');
    show('Key',on);
    $('Graph').replaceChildren();text('Result','');text('Explain','');
    if(!on)return;
    const follows=sheet.a==='follow'?'A':'B',steady=follows==='A'?'B':'A';
    text('Result',steady+' keeps the pulse. '+follows+' moves with the melody. The same soprano plays in both duets.');
    const delta=p.follow.map((t,i)=>Math.round((t-p.steady[i])*1000));
    const span=Math.max(...delta.map(Math.abs));
    // Labels are the soprano note names, even in the accompaniment-only mode.
    for(const [k,word] of [[steady,'Pulse'],[follows,'With the melody']]){
      const row=document.createElement('div');row.textContent=k;
      for(const t of p[k===steady?'steady':'follow']){
        const n=document.createElement('i');n.style.left=(t/p.end*100)+'%';row.append(n);
      }
      row.setAttribute('title',word);$('Graph').append(row);
    }
    const explain=i=>'Note '+(i+1)+' ('+J.harmony.note(p.q.original[0][i].n)+') is '+
      Math.abs(delta[i])+' ms '+(delta[i]>0?'later':'earlier');
    const j=delta.findIndex(t=>Math.abs(t)===span);
    const info=span<20?'Your taps nearly match a steady pulse.':
      explain(j)+(index===0?' and the last E is 181 ms later.':'.');
    text('Explain','The eight marks show each partner’s timing at the melody notes. '+info);
    $('Graph').setAttribute('aria-label',follows+' relative to '+steady+', in milliseconds. '+delta.join(', '));
  }
  function bass(){
    const on=sheet.mark!==null&&sheet.revealed;
    show('Bass',on);
    if(!on){text('Bass','');return}
    const spot=L.locate(p,sheet);
    const note=k=>k+' plays '+spot[k].name+' at '+seconds(spot[k].ms/1000);
    text('Bass','The last bass notes up to your mark · '+note('A')+'. '+note('B')+'.');
  }
  function mark(){
    bass();
    const m=sheet.mark;
    show('Moment',!!m);show('Pin',!!m);
    if(!m)return;
    $('Pin').style.left=Math.min(100,100*m.ms/(p.end*1000))+'%';
    text('When',title(m.key)+' · '+seconds(m.ms/1000)+' into the phrase');
  }
  function ratings(){
    Array.from($('Qualities').children).forEach((row,i)=>{
      row.querySelectorAll('button').forEach((b,j)=>press(b,sheet.ratings[i]===j+1));
    });
  }
  function changeRole(k){
    stop();role=k;controls();const sing=k==='sing';
    press($('Hear'),!sing);press($('Sing'),sing);
    text('Instruction',sing?'Two soft notes give you the pitch. Come in on the next beat, in either octave.':
      'The very same melody, twice. Only the other three voices change their timing.');
    text('Question',sing?'Which would you sing with again?':'Which would you listen to again?');
    choices();advice();
  }
  function openPage(n){
    stop();index=n;sheet=book.pages[n];p=L.performance(index%2,sheet.taps);
    if(book.pages[2]&&$('Phrase').options.length===2)$('Phrase').add(new Option('III · My timing','2'));
    if(!book.pages[2]&&$('Phrase').options.length===3)$('Phrase').remove(2);
    $('Phrase').value=String(n);
    text('Caption',['LISTENING STUDY  /  01','ANOTHER TUNE  /  02','YOUR TIMING  /  03'][n]);
    text('Invite',['Listen once. If this were the music for a scene, what would be happening?',
      'A different line. Would you still choose the same partner?',
      'Your eight cues set the melody. Where does the pianist leave you room?'][n]);
    text('Time',seconds(p.end));text('Now','Ready');
    light=J.stave.melody($('Staff'),p.q);position=-1;
    $('Scene').value=sheet.note;
    mark();ratings();reveal();changeRole(role);
  }
  for(const v of L.choices)button($('Votes'),v,()=>{
    if(!tested())return;
    sheet.answer[role]=sheet.answer[role]===v?null:v;
    revision++;choices();advice();
  });
  L.qualities.forEach((q,i)=>{
    const row=document.createElement('div');row.setAttribute('role','group');row.setAttribute('aria-label',q);
    const t=document.createElement('span');t.textContent=q;row.append(t);
    for(let j=1;j<=5;j++)button(row,String(j),()=>{
      sheet.ratings[i]=sheet.ratings[i]===j?null:j;revision++;ratings();
    });
    $('Qualities').append(row);
  });
  $('Phrase').onchange=()=>openPage(Number($('Phrase').value));
  $('Hear').onclick=()=>changeRole('hear');$('Sing').onclick=()=>changeRole('sing');
  $('Scene').oninput=()=>{sheet.note=$('Scene').value;revision++};
  $('Reveal').onclick=()=>{sheet.revealed=!sheet.revealed;revision++;reveal();choices()};
  $('Teach').onclick=()=>{
    if(!tested()||!L.teach(book,index,role))return;
    revision++;choices();say('Choice taught for '+(role==='hear'?'listening':'singing')+'. Switch phrases and tap Use my choice.');
  };
  $('Forget').onclick=()=>{
    stop();book.memory[role]=null;revision++;choices();say('Preference cleared. Your impressions and answers remain.');
  };
  function clearPlayback(msg){
    if(!$('Cancel').hidden)text('TapCount','Take interrupted. Start again when you’re ready.');
    if(label){label.node.textContent=label.word;label=null}
    for(const b of ['Solo','A','B'])$(b).querySelector('use').setAttribute('href','#play');
    controls();$('Mark').disabled=true;
    $('Head').style.width='0';highlight(-1);
    text('Time',seconds(p.end));text('Now','Ready');
    $('Tap').disabled=false;show('Cancel',false);text('Tap','Tap the first A');
    if(msg)say(msg);
  }
  // Render once at fixed gain, then play the requested section from that
  // same sound. A cut through a held chord never creates a new attack.
  function prepare(s,key,point){
    const part=key==='solo'?'solo':key.slice(0,-1);
    const song=L.take(p,part,part==='solo'?null:L.partner(sheet,letter(key)));
    const cut=L.excerpt(song,point===null?null:song.lead+point);
    const a=J.render(song.events,song.length,true),buffer=s.ctx.createBuffer(2,a.length/2,J.rate);
    for(let i=0;i<2;i++){
      const ch=buffer.getChannelData(i);
      for(let j=0;j<ch.length;j++)ch[j]=a[j*2+i];
    }
    return {...cut,key,buffer,lead:song.lead};
  }
  function queue(s,item){
    const source=s.ctx.createBufferSource(),bus=s.ctx.createGain();
    const start=item.when,end=start+item.length;
    source.buffer=item.buffer;
    bus.gain.setValueAtTime(item.start>0?0:1,start);bus.gain.linearRampToValueAtTime(1,start+.012);
    bus.gain.setValueAtTime(1,end-.03);bus.gain.linearRampToValueAtTime(0,end);
    source.connect(bus);bus.connect(s.partner);
    source.start(start,item.start);source.stop(end+.002);
  }
  function at(s,now=s.ctx.currentTime){
    const item=s.items?.find(c=>now>=c.when&&now<c.when+c.length);
    return item?{key:item.key,t:now-item.when+item.start-item.lead}:null;
  }
  let label;
  async function play(id,keys,point=null){
    const again=playing()?.id===id;
    stop();if(again)return;
    let s;
    try{
      s=desk.create('listening');s.id=id;
      const node=$(id).querySelector('span')||$(id);
      label={node,word:node.textContent};node.textContent='Stop';
      $(id).querySelector('use')?.setAttribute('href','#stop');
      controls();text('Now','Preparing…');
      await s.resume;if(playing()!==s)return;
      s.ready=true;
      s.items=keys.map(k=>prepare(s,k,point));
      let start=s.ctx.currentTime+.055;
      for(const item of s.items){
        item.when=start;queue(s,item);start+=item.length+.7;
      }
      function frame(){
        if(playing()!==s)return;
        const now=s.ctx.currentTime;
        for(const item of s.items)if(!item.done&&now>=item.when+item.length){
          item.done=true;
          // Use my choice plays the taught partner unnamed; counting it as
          // heard would reveal its letter through the vote buttons.
          if(point===null&&item.key!=='solo'&&s.id!=='Use'){
            heard.add(index+item.key);choices();advice();
          }
        }
        if(s.items.at(-1).done){desk.finish();return}
        const hit=at(s,now),t=hit?.t??-1;
        // Use my choice must not name the partner: this phrase's letters
        // are shuffled, so a letter (or a mark that shows one) would
        // unblind its comparison.
        const hidden=s.id==='Use';
        $('Mark').disabled=t<0||hidden;
        text('Now',!hit?(s.items[0].done?'Next take…':'Ready'):(hidden?'Your choice':title(hit.key))+(t<0?' · cue':''));
        text('Time',seconds(Math.max(0,t))+' / '+seconds(p.end));
        $('Head').style.width=Math.max(0,100*t/p.end)+'%';
        // In sing-along the soprano is absent. Never cue the answer by
        // animating one partner's grid on top of the other.
        highlight(!hit||t<0||hit.key.startsWith('sing')?-1:p.follow.findLastIndex(x=>x<=t));
        s.frame=G.requestAnimationFrame(frame);
      }
      frame();
    }catch{
      if(s&&playing()===s)desk.finish();
      say('Audio unavailable. Open in a current browser and tap again.');
    }
  }
  $('Solo').onclick=()=>play('Solo',['solo']);
  for(const key of ['A','B'])$(key).onclick=()=>play(key,[role+key]);
  $('Both').onclick=()=>play('Both',[role+'A',role+'B']);
  $('Use').onclick=()=>{if(book.memory[role])play('Use',[role+remembered()])};
  $('Mark').onclick=()=>{
    const s=playing(),hit=s&&at(s);
    if(!hit||hit.t<0||s.id==='Use')return;
    sheet.mark={key:hit.key,ms:Math.round(1000*hit.t)};revision++;mark();
  };
  $('Class').onclick=()=>desk.study(p.q,L.locate(p,sheet).beat,true);
  $('Unmark').onclick=()=>{sheet.mark=null;revision++;mark();$('Solo').focus({preventScroll:true})};
  $('Around').onclick=()=>play('Around',[role+'A',role+'B'],sheet.mark.ms/1000);
  $('Replay').onclick=()=>play('Replay',[sheet.mark.key],sheet.mark.ms/1000);
  const line=L.performance(0).q.original[0];
  function taps(){
    let s=playing();
    let now=Math.round(G.performance.now());
    try{
      if(!s?.hits){
        if(book.pages[2]&&!G.confirm('Replace your previous take and its impressions after eight taps? Save your book first to keep them.'))return;
        stop();
        now=Math.round(G.performance.now());
        s=desk.create('listening');s.hits=[];s.first=now;
        s.resume.then(()=>{if(s===playing())s.ready=true},()=>{});
        show('Cancel',true);
      }
      let t=now-s.first;
      const dt=t-s.hits.at(-1);
      if(dt<250){text('TapCount','Too close. Give the next note a little more time.');return}
      const restart=dt>2000;
      if(restart){s.hits=[];s.first=now;t=0}
      const i=s.hits.length;
      desk.sound(s,J.event('piano',line[i].n,s.ctx.currentTime+.004,.24,.245));
      s.hits.push(t);G.clearTimeout(s.end);
      text('TapCount',(restart?'New take · ':'')+(i+1)+' of 8 · '+J.harmony.note(line[i].n));
      if(i<7){
        text('Tap','Tap '+J.harmony.note(line[i+1].n)+' · '+(i+2)+' of 8');
        s.end=G.setTimeout(()=>{if(playing()===s){
          desk.finish();text('TapCount','Take paused. Start again when you’re ready.');
        }},2100);
      }else{
        text('Tap','Take complete');$('Tap').disabled=true;show('Cancel',false);
        // Give the eighth note time to sound. A quick navigation must
        // never switch the page after the player has already left it.
        s.end=G.setTimeout(()=>{if(playing()===s){
          book.pages[2]=L.page(s.hits);revision++;
          heard=new Set(Array.from(heard).filter(k=>k[0]!=='2'));
          desk.finish();role='hear';openPage(2);$('Pianist').open=false;
          text('TapCount','Timing saved in My timing. Try both partners.');
          $('Solo').focus({preventScroll:true});$('Staff').scrollIntoView({block:'center'});
        }},270);
      }
    }catch{
      if(playing())desk.finish();
      text('TapCount','Could not play the guide. Open in a current browser.');
    }
  }
  $('Tap').onpointerdown=e=>{if(e.isPrimary&&e.button===0&&!$('Tap').disabled)taps()};
  $('Tap').onclick=e=>{if(e.detail===0||!G.PointerEvent)taps()};
  // A touch pointerdown may not count as a user activation in every
  // browser, so a suspended guide gets another chance on release.
  $('Tap').onpointerup=()=>{const s=playing();if(s?.hits&&s.ctx.state==='suspended')s.ctx.resume().catch(()=>{})};
  $('Cancel').onclick=()=>{stop();text('TapCount','Take cancelled.')};
  $('Pianist').ontoggle=()=>{if(!$('Pianist').open&&playing()?.hits)stop()};
  function replace(next){
    stop();book=next;fileId++;revision++;heard=new Set();role='hear';
    text('TapCount','');$('Pianist').open=false;
    openPage(0);
  }
  $('Save').onclick=()=>{
    desk.save(JSON.stringify(book,null,2),'application/json','Open-Jam-listening.json');
    text('FileMsg','Book prepared. Keep the file private if your impressions are personal.');
  };
  $('Load').onclick=()=>{$('File').value='';$('File').click()};
  $('File').onchange=async()=>{
    const f=$('File').files[0];if(!f)return;
    const id=++fileId,initial=revision;
    try{
      if(f.size>32768)throw Error();
      const next=L.read(await f.text());
      if(id!==fileId)return;
      if(initial!==revision){text('FileMsg','Book changed while loading. Open the file again.');return}
      if(!G.confirm('Replace the book in this tab with your saved book?'))return;
      replace(next);text('FileMsg','Book opened at the first phrase. Hear both takes again before choosing.');
    }catch{
      if(id===fileId)text('FileMsg','Choose an Open Jam listening book (.json, up to 32 KB). Your book is unchanged.');
    }
  };
  $('Reset').onclick=()=>{
    if(!G.confirm('Clear your impressions, marks, choices and taps in this tab?'))return;
    replace(L.fresh());text('FileMsg','New book. Saved files on your device are unchanged.');
  };
  $('Wav').onclick=()=>{
    desk.save(L.pairWav(p,role,sheet),'audio/wav','Open-Jam-'+p.q.work+'-'+(index===2?'taps-':'')+role+'-AB.wav');
    text('FileMsg','Both takes prepared as a single mono WAV.');
  };
  for(const k of ['A','B'])$('Midi'+k).onclick=()=>{
    desk.save(L.midi(p,role,L.partner(sheet,k)),'audio/midi','Open-Jam-'+p.q.work+'-'+(index===2?'taps-':'')+role+'-'+k+'.mid');
    text('FileMsg','MIDI prepared for '+title(role+k)+'.');
  };
  openPage(0);
  function receive(taps){
    if(!L.validTaps(taps))return false;
    if(book.pages[2]&&!G.confirm('Replace My timing and its impressions? Save the listening book first to keep them.'))return false;
    book.pages[2]=L.page(taps.slice());revision++;
    heard=new Set(Array.from(heard).filter(k=>k[0]!=='2'));
    role='hear';openPage(2);$('Pianist').open=false;
    text('TapCount','Eight cues copied from Breathing room.');
    return true;
  }
  return {clearPlayback,receive};
}
J.bindListening=bindListening;
})(globalThis);
