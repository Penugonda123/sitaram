'use client';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {FormEvent,useCallback,useEffect,useState} from 'react';
import {emptyEvent,EventDetails,eventTime,Invitation as Model,sample} from '../lib/model';
import {db,guestReplies,GuestReply,isAdmin,list,save,upload} from '../lib/store';
import Invitation,{MediaImage} from './invitation';

const textFields=[
  ['bride','Bride name'],['groom','Groom name'],['brideInitial','Bride initial'],['groomInitial','Groom initial'],
  ['brideFamily','Bride’s parents and family'],['groomFamily','Groom’s parents and family'],['blessing','Invocation'],
  ['welcome','Welcome message'],['thanks','Blessings and thank-you message'],['contact','Contact number'],
  ['timezone','Event timezone (IANA name)'],['slug','Invitation link slug']
] as const;
const flags=[
  ['showDate','Save the date'],['showStory','Story gallery'],['showCeremony','Wedding ceremony'],
  ['showReception','Reception'],['showRsvp','Guest RSVP'],['petals','Falling petals'],['musicEnabled','Music enabled'],['loop','Loop music']
] as const;
const colours=[['gold','Antique gold'],['ivory','Ivory'],['maroon','Maroon'],['emerald','Emerald'],['saffron','Saffron']] as const;
function draft():Model{
  return {...sample,id:crypto.randomUUID(),slug:'wedding-'+crypto.randomUUID().slice(0,8),published:false};
}
function EventEditor({event,update}:{event:EventDetails;update:(event:EventDetails)=>void}){
  return <div className="fields">
    {([['title','Event name'],['date','Date'],['time','Time / Muhurtham'],['venue','Venue'],['address','Complete address'],['map','Google Maps URL']] as const).map(([key,label])=><label key={key}>{label}<input type={key==='date'||key==='time'?key:'text'} value={event[key]} onChange={e=>update({...event,[key]:e.target.value})}/></label>)}
    <label className="wide">Schedule<textarea value={event.schedule} onChange={e=>update({...event,schedule:e.target.value})}/></label>
  </div>;
}
export default function Admin({mode='list',id}:{mode?:'list'|'new'|'edit';id?:string}){
  const router=useRouter();
  const [auth,setAuth]=useState<boolean|null>(db?null:true);
  const [rows,setRows]=useState<Model[]|null>(null);
  const [current,setCurrent]=useState<Model|null>(null);
  const [status,setStatus]=useState('');
  const [busy,setBusy]=useState(false);
  const [device,setDevice]=useState('mobile');
  const [live,setLive]=useState(true);
  const [dirty,setDirty]=useState(false);
  const [replies,setReplies]=useState<GuestReply[]|null>(null);
  useEffect(()=>{
    if(!db)return;
    const {data:{subscription}}=db.auth.onAuthStateChange((_event,session)=>setAuth(isAdmin(session?.user)));
    return ()=>subscription.unsubscribe();
  },[]);
  useEffect(()=>{
    if(!auth)return;
    let active=true;
    list().then(items=>{
      if(!active)return;
      setRows(items);
      if(mode==='new')setCurrent(draft());
      if(mode==='edit')setCurrent(items.find(x=>x.id===id)??null);
    }).catch(()=>{if(active)setStatus('Could not load invitations. Refresh to try again.');});
    return ()=>{active=false;};
  },[auth,mode,id]);
  const update=useCallback(<K extends keyof Model,>(key:K,value:Model[K])=>{
    setCurrent(previous=>previous?{...previous,[key]:value}:previous);setDirty(true);
  },[]);
  async function signIn(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const fields=new FormData(e.currentTarget);
    const result=await db!.auth.signInWithPassword({email:String(fields.get('email')),password:String(fields.get('password'))});
    if(result.error){setStatus(result.error.message);return;}
    if(!isAdmin(result.data.user)){
      await db!.auth.signOut();
      setStatus('This account does not have studio access.');
      return;
    }
    setStatus('');
  }
  async function persist(published:boolean){
    if(!current)return;
    setBusy(true);
    const next={...current,slug:current.slug.trim().toLowerCase(),published};
    try{
      if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(next.slug)||next.slug===sample.slug)throw new Error('Choose a unique slug using letters, numbers and hyphens.');
      if(published&&(!next.bride.trim()||!next.groom.trim()||!Number.isFinite(eventTime(next.ceremony,next.timezone))))throw new Error('Add both names and a valid ceremony date, time and timezone.');
      await save(next);
      setCurrent(next);setDirty(false);setStatus(published?'Invitation published.':'Draft saved.');
      if(mode==='new')router.replace('/admin/'+next.id+'/edit');
    }catch(error){setStatus((error as Error).message||'Could not save the invitation.');}
    finally{setBusy(false);}
  }
  async function duplicate(row:Model){
    setBusy(true);
    try{
      const copy={...row,id:crypto.randomUUID(),slug:row.slug+'-'+crypto.randomUUID().slice(0,8),published:false};
      await save(copy);router.push('/admin/'+copy.id+'/edit');
    }catch(error){setStatus((error as Error).message||'Could not duplicate the invitation.');}
    finally{setBusy(false);}
  }
  async function media(file:File|undefined,kind:'image'|'audio',apply:(url:string)=>void){
    if(!file)return;
    setBusy(true);
    try{apply(await upload(file,kind));setStatus('Media added. Save to keep your changes.');}
    catch(error){setStatus((error as Error).message||'Could not upload the file.');}
    finally{setBusy(false);}
  }
  async function copyLink(slug:string){
    try{await navigator.clipboard.writeText(location.origin+'/invite/'+slug);setStatus(db?'Invitation link copied.':'Local link copied. Open it in this browser.');}
    catch{setStatus(location.origin+'/invite/'+slug);}
  }
  return <main className="admin">
    <header className="site-head"><Link className="brand" href="/"><span className="brand-mark">❋</span><span>PELLI PATRAM<small>WEDDING ATELIER</small></span></Link><nav><Link href="/admin">Invitations</Link>{db&&auth&&<button onClick={()=>void db?.auth.signOut()}>Sign out</button>}</nav></header>
    {auth===null?<p className="route-message">Checking your session…</p>:!auth?<form className="sign-in panel" onSubmit={signIn}><h1>Sign in to your studio</h1><label>Email<input required type="email" name="email" autoComplete="username"/></label><label>Password<input required type="password" name="password" autoComplete="current-password"/></label><button className="button primary">Sign in</button><p role="status">{status}</p></form>:
    <div className="admin-body">
      <div className="admin-title"><div><div className="eyebrow">{db?'WEDDING ATELIER':'LOCAL WEDDING STUDIO'}</div><h1>{mode==='list'?'Your invitations':mode==='new'?'Create an invitation':'Edit invitation'}</h1></div>{mode==='list'&&<Link className="button primary" href="/admin/new">Create invitation</Link>}</div>
      <p role="status" className="admin-status">{status}</p>
      {mode==='list'&&<><p>{db?'Manage your drafts and published invitations.':'Invitations and RSVPs are saved in this browser.'}</p><div className="listing">{(rows??[]).map(row=><article className="panel" key={row.id}><div><h2>{row.bride} & {row.groom}</h2><p>{row.published?'Published':'Draft'} · {row.slug}</p></div><div className="row-actions"><Link className="button outline" href={'/admin/'+row.id+'/edit'}>Edit</Link><button className="button outline" disabled={busy} onClick={()=>void duplicate(row)}>Duplicate</button>{row.published&&<button className="button outline" onClick={()=>void copyLink(row.slug)}>Copy link</button>}</div></article>)}{rows?.length===0&&<article className="panel"><div><h2>Start with the sample</h2><p>Use the demo details as a starting point.</p></div><button className="button outline" disabled={busy} onClick={()=>void duplicate(sample)}>Duplicate sample</button></article>}</div></>}
      {mode!=='list'&&current&&<div className="editor-layout">
        <div className="editor-fields">
          <details className="panel" open><summary>Names, messages & language</summary><div className="fields">{textFields.map(([key,label])=><label key={key} className={key==='welcome'||key==='thanks'?'wide':undefined}>{label}{key==='welcome'||key==='thanks'?<textarea value={current[key]} onChange={e=>update(key,e.target.value)}/>:<input value={current[key]} onChange={e=>update(key,e.target.value)}/>}</label>)}<label>Language<select value={current.lang} onChange={e=>update('lang',e.target.value as Model['lang'])}><option value="en">English</option><option value="te">Telugu</option></select></label></div></details>
          <details className="panel"><summary>Wedding ceremony</summary><EventEditor event={current.ceremony} update={value=>update('ceremony',value)}/></details>
          <details className="panel"><summary>Reception</summary><EventEditor event={current.reception} update={value=>update('reception',value)}/></details>
          <details className="panel"><summary>Additional events</summary>{current.events.map((event,i)=><div className="nested" key={i}><EventEditor event={event} update={value=>update('events',current.events.map((existing,index)=>index===i?value:existing))}/><button className="button outline" onClick={()=>update('events',current.events.filter((_,index)=>index!==i))}>Remove event</button></div>)}<button className="button outline" onClick={()=>update('events',[...current.events,{...emptyEvent}])}>Add event</button></details>
          <details className="panel"><summary>Story photographs</summary>{current.story.map((card,i)=><div className="nested fields" key={i}><label>Caption<input value={card.caption} onChange={e=>update('story',current.story.map((item,index)=>index===i?{...item,caption:e.target.value}:item))}/></label><label>Photo<input type="file" accept="image/png,image/jpeg,image/webp,image/avif" disabled={busy} onChange={e=>void media(e.target.files?.[0],'image',image=>update('story',current.story.map((item,index)=>index===i?{...item,image}:item)))}/></label>{card.image&&<MediaImage className="thumb" value={card.image} alt="Story photo"/>}<button className="button outline" onClick={()=>update('story',current.story.filter((_,index)=>index!==i))}>Remove photo</button></div>)}<button className="button outline" onClick={()=>{update('story',[...current.story,{image:'',caption:''}]);update('showStory',true);}}>Add story card</button></details>
          <details className="panel"><summary>Artwork, music & theme</summary><div className="fields"><label>Background image<input type="file" accept="image/png,image/jpeg,image/webp,image/avif" disabled={busy} onChange={e=>void media(e.target.files?.[0],'image',value=>update('art',value))}/></label><button className="button outline" onClick={()=>update('art',sample.art)}>Restore sample artwork</button><label>Background position<input value={current.artPosition} onChange={e=>update('artPosition',e.target.value)}/></label><label>Background opacity<input type="range" min="0" max="1" step=".05" value={current.artOpacity} onChange={e=>update('artOpacity',e.target.valueAsNumber)}/></label><label>Animation speed<input type="range" min=".25" max="3" step=".25" value={current.speed} onChange={e=>update('speed',e.target.valueAsNumber)}/></label><label>Font<select value={current.font} onChange={e=>update('font',e.target.value)}>{['Georgia','Times New Roman','Palatino Linotype','Noto Serif Telugu'].map(font=><option key={font}>{font}</option>)}</select></label>{colours.map(([key,label])=><label key={key}>{label}<input type="color" value={current[key]} onChange={e=>update(key,e.target.value)}/></label>)}<label>MP3 music<input type="file" accept=".mp3,audio/mpeg" disabled={busy} onChange={e=>void media(e.target.files?.[0],'audio',value=>{update('music',value);update('musicEnabled',true);})}/></label>{current.music&&<button className="button outline" onClick={()=>update('music','')}>Remove music</button>}</div></details>
          <details className="panel"><summary>Sections & guest settings</summary><div className="fields">{flags.map(([key,label])=><label className="check" key={key}><input type="checkbox" checked={current[key]} onChange={e=>update(key,e.target.checked)}/>{label}</label>)}</div></details>
          {mode==='edit'&&<details className="panel"><summary>Guest responses</summary><button className="button outline" onClick={()=>void guestReplies(current.id).then(setReplies).catch(()=>setStatus('Could not load guest responses.'))}>Load responses</button>{replies?.length===0&&<p>No guest responses yet.</p>}{replies?.map((entry,i)=><div className="nested" key={i}><strong>{entry.name}</strong><p>{entry.attending?'Attending · '+entry.guests:'Declined'}</p>{entry.message&&<p>{entry.message}</p>}</div>)}</details>}
          <div className="row-actions editor-actions"><button className="button outline" disabled={busy} onClick={()=>void persist(current.published)}>{current.published?'Save changes':'Save draft'}</button>{mode==='edit'&&<Link className="button outline" href={'/preview/'+current.id} target="_blank">Preview saved</Link>}<button className="button primary" disabled={busy} onClick={()=>void persist(!current.published)}>{current.published?'Unpublish':'Publish'}</button>{mode==='edit'&&<button className="button outline" disabled={busy} onClick={()=>void duplicate(current)}>Duplicate</button>}{current.published&&!dirty&&<button className="button outline" onClick={()=>void copyLink(current.slug)}>Copy invitation link</button>}</div>
        </div>
        <aside className="preview-panel"><div className="preview-head"><strong>Live preview</strong><button aria-pressed={device==='mobile'} onClick={()=>setDevice('mobile')}>Mobile</button><button aria-pressed={device==='desktop'} onClick={()=>setDevice('desktop')}>Desktop</button><button onClick={()=>setLive(x=>!x)}>{live?'Show envelope':'Skip envelope'}</button></div><div className={'preview-window '+device}><Invitation key={String(live)} invite={current} preview skipEnvelope={live}/></div></aside>
      </div>}
      {mode==='edit'&&rows&&!current&&<p>Invitation unavailable.</p>}
    </div>}
  </main>;
}
