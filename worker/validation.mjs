export class InputError extends Error {}
export const bad=message=>{throw new InputError(message)};
export const str=(x,name,max=300,required=true)=>{if(typeof x!=='string'||x.length>max||(required&&!x.trim()))bad(`Invalid ${name}`);return x.trim()};
export const integer=(x,name,min=0,max=1000000000)=>{if(!Number.isSafeInteger(x)||x<min||x>max)bad(`Invalid ${name}`);return x};
export const one=(x,values,name)=>{if(!values.includes(x))bad(`Invalid ${name}`);return x};
export const date=x=>{if(typeof x!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(x)||Number.isNaN(Date.parse(x))||new Date(x).toISOString().slice(0,10)!==x)bad('Invalid date');return x};
export const id=()=>crypto.randomUUID();
export const uuid=x=>{if(typeof x!=='string'||!/^[-a-zA-Z0-9:]{1,120}$/.test(x))bad('Invalid ID');return x};
