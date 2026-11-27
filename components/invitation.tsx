'use client';
import {AnimatePresence,motion,useReducedMotion} from 'framer-motion';
import {CSSProperties,FormEvent,PointerEvent,useEffect,useRef,useState} from 'react';
import {EventDetails,eventTime,Invitation as Model} from '../lib/model';
import {rsvp,useMedia} from '../lib/store';

function Scratch({label,value,onReveal,buttonLabel}:{label:string;value:string;onReveal:()=>void;buttonLabel:string}){
  const surface=useRef<HTMLCanvasElement>(null);
  const last=useRef<[number,number]|null>(null);
  const [cleared,setCleared]=useState(false);
  function reveal(){if(!cleared){setCleared(true);onReveal();}}
  useEffect(()=>{
    const ctx=surface.current?.getContext('2d');
    if(!ctx)return;
    const fill=ctx.createLinearGradient(0,0,280,175);
    fill.addColorStop(0,'#794f2d');fill.addColorStop(.5,'#e6c991');fill.addColorStop(1,'#92683e');
    ctx.globalCompositeOperation='source-over';ctx.fillStyle=fill;ctx.fillRect(0,0,280,175);
    ctx.fillStyle='#342319';ctx.textAlign='center';ctx.font='24px Georgia';ctx.fillText('✧',140,95);
  },[]);
  function scratch(event:PointerEvent<HTMLCanvasElement>){
    const canvas=event.currentTarget;
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    if(event.type==='pointerdown')canvas.setPointerCapture(event.pointerId);
    if(!canvas.hasPointerCapture(event.pointerId))return;
    const box=canvas.getBoundingClientRect();
    const point:[number,number]=[(event.clientX-box.left)*280/box.width,(event.clientY-box.top)*175/box.height];
    ctx.globalCompositeOperation='destination-out';ctx.lineWidth=56;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(...(last.current??point));ctx.lineTo(point[0]+.01,point[1]);ctx.stroke();
    last.current=point;
  }
  function check(){
    last.current=null;
    const pixels=surface.current?.getContext('2d')?.getImageData(0,0,280,175).data;
    if(!pixels)return;
    let empty=0;for(let i=3;i<pixels.length;i+=16)if(!pixels[i])empty++;
    if(empty/(pixels.length/16)>.46)reveal();
  }
  return <div className="scratch-wrap"><div className="scratch-value"><span aria-hidden={!cleared}>{value}</span><canvas ref={surface} width={280} height={175} hidden={cleared} onPointerDown={scratch} onPointerMove={scratch} onPointerUp={check} onPointerCancel={check} aria-hidden="true"/></div><button disabled={cleared} onClick={reveal}>{cleared?label:buttonLabel}</button></div>;
}
function Countdown({at,lang}:{at:number;lang:string}){
  const [seconds,setSeconds]=useState<number|null>(null);
  useEffect(()=>{
    if(!Number.isFinite(at))return;
    const tick=()=>setSeconds(Math.max(0,Math.floor((at-Date.now())/1000)));
    tick();const interval=setInterval(tick,1000);return ()=>clearInterval(interval);
  },[at]);
  if(seconds===null||!Number.isFinite(at))return null;
  const amounts=[Math.floor(seconds/86400),Math.floor(seconds%86400/3600),Math.floor(seconds%3600/60),seconds%60];
  return <div className="countdown" aria-label="Time until the ceremony">{(lang==='te'?['రోజులు','గంటలు','నిమిషాలు','సెకన్లు']:['Days','Hours','Minutes','Seconds']).map((name,i)=><div key={name}><strong>{String(amounts[i]).padStart(2,'0')}</strong><small>{name}</small></div>)}</div>;
}
function calendar(event:EventDetails,zone:string){
  const start=eventTime(event,zone);
  const icsDate=(time:number)=>new Date(time).toISOString().replace(/[-:]|\.\d{3}/g,'');
  const escape=(str:string)=>str.replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/([,;])/g,'\\$1');
  const body=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Sita Rama//Wedding//EN','BEGIN:VEVENT','UID:'+crypto.randomUUID()+'@sita-rama','DTSTAMP:'+icsDate(Date.now()),'DTSTART:'+icsDate(start),'DTEND:'+icsDate(start+3600000),'SUMMARY:'+escape(event.title),'LOCATION:'+escape(event.venue+', '+event.address),'END:VEVENT','END:VCALENDAR'].join('\r\n');
  const url=URL.createObjectURL(new Blob([body],{type:'text/calendar'}));
  const link=document.createElement('a');link.href=url;link.download='wedding.ics';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function EventCard({event,zone,lang,evening=false}:{event:EventDetails;zone:string;lang:string;evening?:boolean}){
  const date=eventTime(event,zone);
  const map=/^https?:\/\//i.test(event.map)?event.map:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(event.venue+', '+event.address);
  return <section className={'invite-section event-section'+(evening?' evening':'')}><span className="section-ornament" aria-hidden="true">❋</span><h2>{event.title}</h2>{Number.isFinite(date)&&<p className="event-date">{new Intl.DateTimeFormat(lang,{dateStyle:'full',timeStyle:'short',timeZone:zone}).format(date)}</p>}<h3>{event.venue}</h3><p>{event.address}</p>{event.schedule&&<p className="schedule">{event.schedule}</p>}<div className="event-actions"><a className="button outline" href={map} target="_blank" rel="noreferrer">{lang==='te'?'గూగుల్ మ్యాప్స్':'Google Maps'}</a>{Number.isFinite(date)&&<button className="button outline" onClick={()=>calendar(event,zone)}>{lang==='te'?'క్యాలెండర్‌కు జోడించండి':'Add to calendar'}</button>}</div></section>;
}
export function MediaImage({value,alt,className}:{value:string;alt:string;className?:string}){
  const src=useMedia(value);
  return src?<img src={src} alt={alt} className={className} loading="lazy"/>:null;
}
function Story({cards,title}:{cards:Model['story'];title:string}){
  const [page,setPage]=useState(0);
  const rail=useRef<HTMLDivElement>(null);
  function move(next:number){rail.current?.children[next]?.scrollIntoView({behavior:'instant',block:'nearest',inline:'start'});}
  return <section className="invite-section story"><h2>{title}</h2><div className="story-rail" ref={rail} onScroll={e=>setPage(Math.round(e.currentTarget.scrollLeft/e.currentTarget.clientWidth))}>{cards.map((card,i)=><figure key={i}>{card.image&&<MediaImage value={card.image} alt=""/>}<figcaption>{card.caption}</figcaption></figure>)}</div><div className="story-controls"><button onClick={()=>move(page-1)} disabled={!page} aria-label="Previous story">‹</button><span>{page+1} / {cards.length}</span><button onClick={()=>move(page+1)} disabled={page>=cards.length-1} aria-label="Next story">›</button></div></section>;
}
export default function Invitation({invite,preview=false,skipEnvelope=false}:{invite:Model;preview?:boolean;skipEnvelope?:boolean}){
  const [phase,setPhase]=useState<'sealed'|'opening'|'open'>(skipEnvelope?'open':'sealed');
  const [playing,setPlaying]=useState(false);
  const [muted,setMuted]=useState(false);
  const [revealed,setRevealed]=useState(0);
  const [reply,setReply]=useState('');
  const [sending,setSending]=useState(false);
  const audio=useRef<HTMLAudioElement>(null);
  const welcome=useRef<HTMLElement>(null);
  const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  const reduce=useReducedMotion();
  const art=useMedia(invite.art);
  const music=useMedia(invite.music);
  const tel=invite.contact.replace(/[^+0-9]/g,'');
  const telugu=invite.lang==='te';
  const dateLabels=telugu?['నెల','తేదీ','సంవత్సరం']:['month','day','year'];
  const speed=Math.min(3,Math.max(.25,invite.speed||1));
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  useEffect(()=>{if(phase==='open'&&!preview)welcome.current?.focus({preventScroll:true});},[phase,preview]);
  function open(){
    if(phase!=='sealed')return;
    if(music&&invite.musicEnabled)void audio.current?.play().catch(()=>{});
    setPhase('opening');timer.current=setTimeout(()=>setPhase('open'),reduce?0:1250/speed);
  }
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setSending(true);setReply('');
    const form=event.currentTarget;const values=new FormData(form);const attending=values.get('attendance')==='yes';
    try{
      const name=String(values.get('name')).trim();
      if(!name)throw new Error('Enter your name.');
      await rsvp(invite,{name,attending,guests:attending?Number(values.get('guests')):0,message:String(values.get('message'))});
      form.reset();setReply(telugu?'ధన్యవాదాలు. మీ స్పందన నమోదైంది.':'Thank you. Your RSVP has been saved.');
    }catch(error){setReply(error instanceof Error?error.message:'Could not save your RSVP. Please try again.');}
    finally{setSending(false);}
  }
  const date=invite.ceremony.date?new Date(invite.ceremony.date+'T12:00:00Z'):null;
  const values=date&&Number.isFinite(+date)?[new Intl.DateTimeFormat(invite.lang,{month:'short',timeZone:'UTC'}).format(date),date.getUTCDate().toString(),date.getUTCFullYear().toString()]:null;
  const style={'--gold':invite.gold,'--ivory':invite.ivory,'--maroon':invite.maroon,'--emerald':invite.emerald,'--saffron':invite.saffron,'--font':invite.font+', Noto Serif Telugu, Georgia, serif','--turn':(1/speed)+'s'} as CSSProperties;
  return <main className="invitation" style={style} lang={invite.lang}>
    {music&&invite.musicEnabled&&<audio ref={audio} src={music||undefined} loop={invite.loop} preload="none" muted={muted} onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)}/>}
    <AnimatePresence>{phase!=='open'&&<motion.section className="envelope-stage" key="envelope" exit={{opacity:0}} transition={{duration:reduce?0:.35}} aria-label="Wedding envelope">
      <div className="envelope-top"><span>✧</span> {telugu?'వివాహ ఆహ్వానం':'THE WEDDING INVITATION'} <span>✧</span></div>
      <div className={'envelope '+phase}>
        <div className="envelope-back"/><div className="letter"><img src={art||undefined} alt=""/><span>{invite.bride} & {invite.groom}</span></div><div className="envelope-front"/><div className="flap"/>
        <button className="wax" aria-label="Open invitation" onClick={open} disabled={phase==='opening'}>{invite.brideInitial}<i>&</i>{invite.groomInitial}</button>
      </div>
      <div className="envelope-bottom"><strong>{invite.bride} <i>&</i> {invite.groom}</strong><button onClick={open} disabled={phase==='opening'}>{telugu?'తెరవడానికి నొక్కండి':'Tap to open'}</button></div>
    </motion.section>}</AnimatePresence>
    {phase==='open'&&<>
      <section className="divine-welcome" ref={welcome} tabIndex={-1} onPointerMove={e=>{if(reduce||e.pointerType!=='mouse')return;const b=e.currentTarget.getBoundingClientRect();e.currentTarget.style.setProperty('--parallax-x',((e.clientX-b.left)/b.width-.5)*14+'px');}} onPointerLeave={e=>e.currentTarget.style.removeProperty('--parallax-x')}>
        {art&&<img className="divine-art" src={art||undefined} alt="Lord Rama and Goddess Sita" style={{objectPosition:invite.artPosition,opacity:invite.artOpacity}}/>}<div className="divine-border"/>
        {invite.petals&&!reduce&&<div className="petals" aria-hidden="true">{Array.from({length:14},(_,i)=><span key={i} style={{left:(i*29%97)+'%',animationDelay:(i*-.67)+'s',animationDuration:(7+i%5)/speed+'s'}}/>)}</div>}
        <div className="welcome-copy"><div className="eyebrow">{invite.blessing}</div><h1>{invite.bride} <em>&</em> {invite.groom}</h1><p>{invite.welcome}</p><p className="families">{[invite.brideFamily,invite.groomFamily].filter(Boolean).join('  ·  ')}</p>{(invite.showDate||invite.showStory||invite.showCeremony||invite.showReception||invite.showRsvp||invite.events.length>0)&&<a href="#details">{telugu?'వివరాలు':'Explore the invitation'} <span aria-hidden="true">⌄</span></a>}</div>
      </section>
      <div id="details">
      {invite.showDate&&values&&<section className="invite-section date-section"><span className="section-ornament">✧</span><h2>{telugu?'వివాహ తేదీ':'Save the date'}</h2><p>{telugu?'తేదీని చూడటానికి స్క్రాచ్ చేయండి':'Scratch the gold to reveal our wedding date.'}</p><div className="scratch-grid">{values.map((value,i)=><Scratch key={i} value={value} label={dateLabels[i]} buttonLabel={telugu?dateLabels[i]+' చూడండి':'Reveal '+dateLabels[i]} onReveal={()=>setRevealed(n=>n+1)}/>)}</div>{revealed===3&&<motion.div className="reveal-ornament" initial={{opacity:0,scale:reduce?1:.7}} animate={{opacity:1,scale:1}} aria-live="polite" aria-label={telugu?'వివాహ తేదీ వెల్లడైంది':'Wedding date revealed'}>✦　❋　✦{invite.petals&&!reduce&&<div className="date-petals" aria-hidden="true">{Array.from({length:10},(_,i)=><span key={i} style={{'--petal-angle':i*36+'deg','--petal-flight':.85/speed+'s'} as CSSProperties}/>)}</div>}</motion.div>}<Countdown lang={invite.lang} at={eventTime(invite.ceremony,invite.timezone)}/></section>}
      {invite.showStory&&invite.story.length>0&&<Story cards={invite.story} title={telugu?'మా కథ':'Our story'}/>}
      {invite.showCeremony&&<EventCard event={invite.ceremony} zone={invite.timezone} lang={invite.lang}/>}
      {invite.events.map((event,i)=><EventCard key={i} event={event} zone={invite.timezone} lang={invite.lang}/>)}
      {invite.showReception&&<EventCard event={invite.reception} zone={invite.timezone} lang={invite.lang} evening/>}
      <section className="invite-section reply-section"><span className="section-ornament">❋</span><h2>{telugu?'మీ ఆశీస్సులు':'With your blessings'}</h2><p>{invite.thanks}</p>
      {invite.showRsvp&&!preview&&<form onSubmit={submit}><label>{telugu?'అతిథి పేరు':'Guest name'}<input name="name" required maxLength={120}/></label><label>{telugu?'మీరు హాజరవుతారా?':'Will you attend?'}<select name="attendance"><option value="yes">{telugu?'హాజరవుతాను':'Joyfully accepts'}</option><option value="no">{telugu?'హాజరు కాలేను':'Regretfully declines'}</option></select></label><label>{telugu?'అతిథుల సంఖ్య':'Number of attendees'}<input name="guests" type="number" min={1} max={20} defaultValue={1} required/></label><label>{telugu?'సందేశం (ఐచ్ఛికం)':'Message (optional)'}<textarea name="message" maxLength={2000}/></label><button className="button primary" disabled={sending}>{sending?(telugu?'పంపుతోంది…':'Sending…'):(telugu?'స్పందన పంపండి':'Send RSVP')}</button><p role="status">{reply}</p></form>}{invite.showRsvp&&preview&&<p>Guest RSVP form is available on the published invitation.</p>}
      {!preview&&<div className="event-actions">{tel&&<a className="button outline" href={'tel:'+tel}>{telugu?'కుటుంబానికి కాల్ చేయండి':'Call the family'}</a>}<button className="button outline" onClick={()=>window.open('https://wa.me/?text='+encodeURIComponent(invite.bride+' & '+invite.groom+' · '+location.href),'_blank','noopener,noreferrer')}>{telugu?'వాట్సాప్‌లో షేర్ చేయండి':'Share on WhatsApp'}</button></div>}</section>
      </div>
      {music&&invite.musicEnabled&&<div className="music"><button aria-label={playing?'Pause music':'Play music'} onClick={()=>{const a=audio.current;if(a?.paused)void a.play().catch(()=>setReply('Music could not be played.'));else a?.pause();}}>{playing?'Ⅱ':'♫'}</button><button aria-label={muted?'Unmute music':'Mute music'} aria-pressed={muted} onClick={()=>setMuted(x=>!x)}>{muted?'◌':'♪'}</button></div>}
    </>}
  </main>;
}
