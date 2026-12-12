import {useState,type FormEvent} from 'react';
import {type State} from '../lib/api';
import type {Mutate} from '../features/operate/Orders';

function readPhoto(file:File):Promise<string> {
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onerror=()=>reject(new Error('Could not read this photo'));
    reader.onload=()=>resolve(String(reader.result).split(',')[1]);
    reader.readAsDataURL(file);
  });
}

export function Photos({s,owner,ownerId,save,label}:{s:State;owner:'order'|'stage'|'product';ownerId:string;save:Mutate;label:string}){
  const photos=s.photos.filter(p=>p[owner+'_id']===ownerId);
  const [error,setError]=useState(''),[busy,setBusy]=useState(false);
  async function upload(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const form=event.currentTarget, data=new FormData(form), file=data.get('photo');
    setError('');
    if(!(file instanceof File)||!file.size||file.size>2097152){setError('Choose a JPEG or PNG up to 2 MiB');return}
    setBusy(true);
    try {
      await save('photos',{owner,owner_id:ownerId,caption:data.get('caption'),image:await readPhoto(file)});
      form.reset();
    } catch(e){setError((e as Error).message)} finally{setBusy(false)}
  }
  return <details className="photos"><summary>{label} ({photos.length})</summary>
    {photos.length>0&&<div className="photo-list">{photos.map(p=><figure key={p.id}>
      <a href={'/api/photos/'+p.id} target="_blank" rel="noreferrer"><img loading="lazy" alt={p.caption||label} src={'/api/photos/'+p.id}/></a>
      {p.caption&&<figcaption>{p.caption}</figcaption>}
    </figure>)}</div>}
    <form className="form" onSubmit={upload}>
      <label>Photograph (JPEG or PNG, up to 2 MiB)<input type="file" name="photo" accept="image/png,image/jpeg" required/></label>
      <label>Caption<input name="caption" maxLength={300}/></label>
      {error&&<p role="alert" className="error">{error}</p>}
      <button className="secondary" disabled={busy}>{busy?'Uploading…':'Attach photograph'}</button>
    </form>
  </details>;
}
