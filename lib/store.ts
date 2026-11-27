import {useEffect,useState} from 'react';
import {createClient,type User} from '@supabase/supabase-js';
import {Invitation,sample} from './model';
const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const db=url && key ? createClient(url,key) : null;
export function isAdmin(user:User|null|undefined){return user?.app_metadata.wedding_role==='admin';}
export function localList():Invitation[]{
  return JSON.parse(localStorage.getItem('sita.invites') ?? '[]').map((x:Invitation)=>({...sample,...x}));
}
export async function list():Promise<Invitation[]> {
  if(!db) return localList();
  const {data:{user},error:authError}=await db.auth.getUser();
  if(authError || !user || !isAdmin(user)) throw authError ?? new Error('Sign in with an admin account to open the studio.');
  const {data,error}=await db.from('invitations').select('id,slug,published,content').eq('owner_id',user.id);
  if(error) throw error;
  return data.map(row=>({...sample,...row.content,id:row.id,slug:row.slug,published:row.published}));
}
export async function save(invite:Invitation){
  if(!db){
    const rows=localList();
    if(invite.slug===sample.slug || rows.some(x=>x.slug===invite.slug&&x.id!==invite.id)) throw new Error('That slug is already in use.');
    localStorage.setItem('sita.invites',JSON.stringify([invite,...rows.filter(x=>x.id!==invite.id)]));
    return;
  }
  const {data:{user},error:authError}=await db.auth.getUser();
  if(authError || !user || !isAdmin(user)) throw authError ?? new Error('Sign in with an admin account to save.');
  const {id,slug,published,...content}=invite;
  const {error}=await db.from('invitations').upsert({id,slug,published,owner_id:user.id,content});
  if(error) throw error;
}
export async function readPublic(slug:string):Promise<Invitation|null>{
  if(slug===sample.slug)return sample;
  if(!db)return localList().find(x=>x.slug===slug&&x.published)??null;
  const {data,error}=await db.from('invitations').select('id,slug,published,content').eq('slug',slug).eq('published',true).maybeSingle();
  if(error)throw error;
  return data?{...sample,...data.content,id:data.id,slug:data.slug,published:data.published}:null;
}
export async function upload(file:File,kind:'image'|'audio'){
  if(kind==='image'&&!['image/png','image/jpeg','image/webp','image/avif'].includes(file.type))throw new Error('Choose a PNG, JPEG, WebP or AVIF image.');
  if(kind==='audio'&&file.type!=='audio/mpeg'&&!file.name.toLowerCase().endsWith('.mp3'))throw new Error('Choose an MP3 file.');
  if(!db) return await new Promise<string>((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result));
    reader.onerror=()=>reject(new Error('Could not read the file.'));
    reader.readAsDataURL(file);
  });
  const {data:{user}}=await db.auth.getUser();
  if(!user || !isAdmin(user))throw new Error('Sign in with an admin account to upload.');
  const path=user.id+'/'+crypto.randomUUID()+(kind==='audio'?'.mp3':'');
  const {error}=await db.storage.from('wedding-media').upload(path,file,{contentType:kind==='audio'?'audio/mpeg':file.type});
  if(error)throw error;
  const registered=await db.from('media_assets').insert({owner_id:user.id,path,kind});
  if(registered.error){
    await db.storage.from('wedding-media').remove([path]);
    throw registered.error;
  }
  return 'wedding-media:'+path;
}
export async function rsvp(invite:Invitation,reply:{name:string;attending:boolean;guests:number;message:string}){
  if(!db || invite.id===sample.id){
    const rows=JSON.parse(localStorage.getItem('sita.rsvps')??'[]');
    localStorage.setItem('sita.rsvps',JSON.stringify([...rows,{...reply,invitation_id:invite.id}]));
    return;
  }
  const {error}=await db.from('rsvps').insert({...reply,invitation_id:invite.id});
  if(error)throw error;
}

export function useMedia(value:string){
  const [resolved,setResolved]=useState<{value:string;url:string}|null>(null);
  const remote=value.startsWith('wedding-media:');
  useEffect(()=>{
    if(!remote||!db)return;
    let active=true;
    const refresh=()=>void db!.storage.from('wedding-media').createSignedUrl(value.slice('wedding-media:'.length),900).then(({data})=>{
      if(active)setResolved({value,url:data?.signedUrl??''});
    });
    refresh();
    const interval=setInterval(refresh,840000);
    return ()=>{active=false;clearInterval(interval);};
  },[value,remote]);
  return remote?(resolved?.value===value?resolved.url:''):value;
}
export interface GuestReply {name:string;attending:boolean;guests:number;message:string}
export async function guestReplies(id:string):Promise<GuestReply[]>{
  if(!db) return JSON.parse(localStorage.getItem('sita.rsvps')??'[]').filter((row:{invitation_id:string})=>row.invitation_id===id);
  const {data,error}=await db.from('rsvps').select('name,attending,guests,message').eq('invitation_id',id).order('submitted_at',{ascending:false});
  if(error)throw error;
  return data;
}
