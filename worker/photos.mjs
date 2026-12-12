import {bad,one,str,uuid} from './validation.mjs';

const owners = {order:'orders',stage:'stages',product:'products'};
const png = [137,80,78,71,13,10,26,10];

export async function savePhoto(body, photoId, bucket, {exists,add}) {
  const owner = one(body.owner,Object.keys(owners),'photo owner');
  const ownerId = uuid(body.owner_id);
  await exists(owners[owner],ownerId);
  const caption = str(body.caption ?? '', 'caption', 300, false);
  if(typeof body.image !== 'string' || body.image.length > 2796204) bad('Choose a JPEG or PNG up to 2 MiB');
  let bytes;
  try {bytes=Uint8Array.from(atob(body.image), c=>c.charCodeAt(0))}
  catch {bad('Invalid photo data')}
  if (!bytes.length || bytes.length > 2097152) bad('Choose a JPEG or PNG up to 2 MiB');
  const isPng = png.every((v,i)=>bytes[i]===v) && bytes.length>=33 && String.fromCharCode(...bytes.slice(12,16))==='IHDR';
  const isJpeg = bytes[0]===255 && bytes[1]===216 && bytes[2]===255 && bytes.at(-2)===255 && bytes.at(-1)===217;
  if (!isPng && !isJpeg) bad('Choose a JPEG or PNG photograph');
  const mime = isPng ? 'image/png' : 'image/jpeg';
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  const objectKey = 'photos/'+Array.from(digest,n=>n.toString(16).padStart(2,'0')).join('');
  await bucket.put(objectKey,bytes);
  add(`INSERT INTO photos(id,${owner}_id,object_key,mime_type,byte_size,caption) VALUES(?,?,?,?,?,?)`,
      photoId,ownerId,objectKey,mime,bytes.length,caption);
}
