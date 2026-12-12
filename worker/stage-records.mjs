import {bad,integer,one,str,uuid} from './validation.mjs';

export function stageRecord(path,body,entity,actor,add){
  switch(path){
    case '/api/stage-check':
      add('INSERT INTO stage_checklist(id,stage_id,description) VALUES(?,?,?)',entity,uuid(body.stage_id),str(body.description,'checklist item',300));
      break;
    case '/api/stage-note':
      add('INSERT INTO stage_records(id,stage_id,kind,note,active_minutes,actor) VALUES(?,?,?,?,?,?)',
        entity,uuid(body.stage_id),one(body.kind,['note','rejection','rework'],'record type'),str(body.note,'note',1000),integer(body.active_minutes??0,'additional labour',0,100000),actor);
      break;
    case '/api/production-batch':{
      if(!Array.isArray(body.stages)||body.stages.length<2||body.stages.length>12)bad('Choose two to twelve stages');
      add('INSERT INTO production_batches(id,name,actor) VALUES(?,?,?)',entity,str(body.name,'batch name',150),actor);
      for(const row of body.stages){
        const stage=uuid(row?.stage_id);
        add('INSERT INTO production_batch_stages(batch_id,stage_id) VALUES(?,?)',entity,stage);
        add("UPDATE stages SET status='done',active_minutes=?,completed_by=?,completed_at=CURRENT_TIMESTAMP WHERE id=?",
          integer(row.active_minutes,'allocated minutes',0,100000),actor,stage);
      }
      break;
    }
  }
}
