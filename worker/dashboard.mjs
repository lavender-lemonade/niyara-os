import {bad,integer,one,str} from './validation.mjs';

export const widgets=['dispatch','tasks','queue','stock','activity','calendar'];
export function founders(env,actor){
  return [...new Set([...String(env.FOUNDER_EMAILS??'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean),actor])];
}

export function saveDashboard(input,actor,add){
  const name=str(input.display_name,'display name',80);
  const revision=integer(input.revision,'dashboard revision');
  if(!Array.isArray(input.widgets)||input.widgets.length!==widgets.length ||
    new Set(input.widgets.map(w=>w?.widget)).size!==widgets.length)bad('Invalid dashboard layout');
  add(`INSERT INTO founder_profiles(email,display_name,revision) VALUES(?,?,?)
    ON CONFLICT(email) DO UPDATE SET display_name=excluded.display_name,revision=excluded.revision`,actor,name,revision+1);
  add('DELETE FROM dashboard_widgets WHERE founder=?',actor);
  input.widgets.forEach((row,i)=>{
    const key=one(row.widget,widgets,'widget');
    if(typeof row.visible!=='boolean'||typeof row.expanded!=='boolean')bad('Invalid widget settings');
    add('INSERT INTO dashboard_widgets(founder,widget,position,visible,expanded) VALUES(?,?,?,?,?)',
      actor,key,i,Number(row.visible),Number(row.expanded));
  });
}
