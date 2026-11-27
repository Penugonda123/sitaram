'use client';
import {useEffect,useState} from 'react';
import {Invitation as Model,sample} from '../lib/model';
import {list,readPublic} from '../lib/store';
import Invitation from './invitation';
export default function View({segment,preview=false}:{segment:string;preview?:boolean}){
  const [result,setResult]=useState<{data:Model|null;message:string}|null>(!preview&&segment===sample.slug?{data:sample,message:''}:null);
  useEffect(()=>{
    let active=true;
    const request=preview?list().then(rows=>rows.find(row=>row.id===segment)??null):readPublic(segment);
    request.then(data=>{if(active)setResult({data,message:data?'':preview?'Sign in to preview this invitation.':'This invitation is unavailable.'});}).catch(()=>{if(active)setResult({data:null,message:preview?'Sign in to preview this invitation.':'Could not load the invitation.'});});
    return ()=>{active=false;};
  },[segment,preview]);
  return result?.data?<Invitation invite={result.data} preview={preview}/>:<main className="route-message"><p>{result?.message??'Opening invitation…'}</p><a href={preview?'/admin':'/'}>{preview?'Open studio':'Back to home'}</a></main>;
}
