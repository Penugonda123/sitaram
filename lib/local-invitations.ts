import {Invitation,sample} from './model';

const storeName='invitations';
const recordKey='all';
const legacyKey='sita.invites';

function legacyInvitations():Invitation[]{
  return JSON.parse(localStorage.getItem(legacyKey)??'[]');
}

function openDatabase():Promise<IDBDatabase>{
  return new Promise((resolve,reject)=>{
    if(!globalThis.indexedDB){
      reject(new Error('This browser does not support local invitation storage.'));
      return;
    }
    const request=indexedDB.open('sita-studio',1);
    request.onupgradeneeded=()=>request.result.createObjectStore(storeName);
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}

export async function localList():Promise<Invitation[]>{
  const database=await openDatabase();
  try{
    const rows=await new Promise<Invitation[]|undefined>((resolve,reject)=>{
      const request=database.transaction(storeName).objectStore(storeName).get(recordKey);
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    return (rows??legacyInvitations()).map(invite=>({...sample,...invite}));
  }finally{
    database.close();
  }
}

export async function saveLocal(invite:Invitation):Promise<void>{
  const database=await openDatabase();
  try{
    await new Promise<void>((resolve,reject)=>{
      const transaction=database.transaction(storeName,'readwrite');
      const store=transaction.objectStore(storeName);
      const request=store.get(recordKey);
      let failure:unknown;
      request.onsuccess=()=>{
        try{
          const rows:Invitation[]=request.result??legacyInvitations();
          if(invite.slug===sample.slug||rows.some(row=>row.slug===invite.slug&&row.id!==invite.id)){
            throw new Error('That slug is already in use.');
          }
          store.put([invite,...rows.filter(row=>row.id!==invite.id)],recordKey);
        }catch(error){
          failure=error;
          transaction.abort();
        }
      };
      transaction.oncomplete=()=>resolve();
      transaction.onabort=()=>{
        const cause=failure??transaction.error;
        reject(cause instanceof DOMException&&cause.name==='QuotaExceededError'
          ?new Error('Your browser has run out of space for local invitations. Select smaller photos or audio and try saving again.')
          :cause??new Error('Could not save the invitation locally.'));
      };
    });
  }finally{
    database.close();
  }
}
