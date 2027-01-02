import React,{useState} from 'react';
import {Alert,Button,Dialog,DialogActions,DialogContent,DialogTitle,MenuItem,Stack,TextField} from '@mui/material';
import {musicApi} from '../../lib/musicGraciouslyApi';
import {localDateTime,futureLocalStart} from '../../lib/lessonScheduling';

const metadata=/<!--(?:MUSIC_EXERCISE_V2|GUITAR_EXERCISE_V1):[^>]+-->/g;
const errorText=e=>typeof e?.response?.data?.detail==='string'?e.response.data.detail:Array.isArray(e?.response?.data?.detail)?e.response.data.detail.map(d=>d.msg).join('; '):'Could not complete the request. Refresh before retrying.';
export default function LearningRecordActions({record,kind,onSaved,onDeleted,onRefresh,canEdit=true,canDelete=true}){
  const [dialog,setDialog]=useState(''),[form,setForm]=useState({}),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
  const classroom=kind==='classroom',assignment=kind==='assignment',lesson=!classroom&&!assignment;
  const name=classroom?'classroom':assignment?(record.work_type==='task'?'task':'assignment'):'lesson';
  const base=(classroom?'/api/platform/classrooms/':assignment?'/api/platform/assignments/':kind==='legacy-lesson'?'/api/learning/lessons/legacy/':'/api/learning/lessons/')+record.id;
  function open(mode){
    setError('');setNotice('');
    setForm({name:record.name||'',instrument:record.instrument||'',title:record.title||'',description:String(record.description||'').replace(metadata,'').trim(),due_at:record.due_at?localDateTime(record.due_at):'',difficulty:record.difficulty||'intermediate',estimated_minutes:record.estimated_minutes??'',starts_at:record.starts_at?localDateTime(record.starts_at):'',duration_minutes:record.duration_minutes??Math.round((new Date(record.ends_at)-new Date(record.starts_at))/60000)});
    setDialog(mode);
  }
  function change(key,value){setForm(old=>({...old,[key]:value}));}
  async function save(){
    if(busy)return;
    setError('');setBusy(true);
    try{
      if(dialog==='delete'){
        const {data}=await musicApi.delete(base);
        setNotice(data.archived?'Archived to preserve existing learning history.':'Deleted successfully.');
        onDeleted?.(record.id,data);
      }else{
        let payload;
        if(classroom)payload={name:form.name.trim(),instrument:form.instrument||null,description:form.description};
        else if(assignment){
          const legacy=String(record.description||'').match(metadata)||[];
          payload={title:form.title.trim(),description:[form.description.trim(),...legacy].filter(Boolean).join('\n\n'),due_at:form.due_at?new Date(form.due_at).toISOString():null,difficulty:form.difficulty,estimated_minutes:form.estimated_minutes===''?null:Number(form.estimated_minutes)};
        }else{
          const start=futureLocalStart(form.starts_at),duration=Number(form.duration_minutes);
          if(!start||!Number.isInteger(duration)||duration<15||duration>180){setError('Select a future start and a duration between 15 and 180 minutes.');return;}
          payload={starts_at:start,duration_minutes:duration};
        }
        const {data}=kind==='direct-lesson'?await musicApi.post(base+'/reschedule',payload):await musicApi.patch(base,payload);
        onSaved?.(data.classroom||data.assignment||data.slot||null);
        setNotice('Changes saved.');
      }
      setDialog('');
      await onRefresh?.();
    }catch(e){setError(errorText(e));}
    finally{setBusy(false);}
  }
  return <Stack spacing={.5} sx={{minWidth:0}}>
    <Stack direction="row" flexWrap="wrap" gap={1}>
      {canEdit&&<Button size="small" variant="outlined" disabled={busy} onClick={()=>open('edit')}>Edit {name}</Button>}
      {canDelete&&<Button size="small" color="error" disabled={busy} onClick={()=>open('delete')}>Delete {name}</Button>}
    </Stack>
    {!dialog&&notice&&<Alert severity="success">{notice}</Alert>}
    {!dialog&&error&&<Alert severity="error">{error}</Alert>}
    <Dialog open={Boolean(dialog)} onClose={()=>{if(!busy)setDialog('');}} fullWidth maxWidth="sm">
      <DialogTitle>{dialog==='delete'?'Delete '+name:'Edit '+name}</DialogTitle>
      <DialogContent><Stack spacing={2} sx={{pt:1}}>
        {error&&<Alert severity="error">{error}</Alert>}
        {dialog==='delete'?<Alert severity="warning">{assignment?'Unused work will be deleted permanently. Work with attempts or submissions will be archived instead.':classroom?'Only classrooms without learning or payment history can be permanently deleted.':'Only future lessons without booking or payment history can be deleted. Cancel booked lessons instead.'}</Alert>:<>
          {classroom&&<><TextField label="Classroom name" value={form.name??''} onChange={e=>change('name',e.target.value)} required inputProps={{maxLength:180}}/><TextField label="Instrument" value={form.instrument??''} onChange={e=>change('instrument',e.target.value)} inputProps={{maxLength:120}}/></>}
          {assignment&&<TextField label="Title" value={form.title??''} onChange={e=>change('title',e.target.value)} required inputProps={{maxLength:220}}/>}
          {!lesson&&<TextField label="Description" multiline minRows={2} value={form.description??''} onChange={e=>change('description',e.target.value)} inputProps={{maxLength:10000}}/>}
          {assignment&&<><TextField type="datetime-local" label="Deadline (optional)" InputLabelProps={{shrink:true}} value={form.due_at??''} onChange={e=>change('due_at',e.target.value)}/><TextField select label="Difficulty" value={form.difficulty??'intermediate'} onChange={e=>change('difficulty',e.target.value)}>{['beginner','intermediate','advanced'].map(v=><MenuItem key={v} value={v}>{v}</MenuItem>)}</TextField><TextField type="number" label="Estimated minutes" value={form.estimated_minutes??''} onChange={e=>change('estimated_minutes',e.target.value)} inputProps={{min:1,max:480,step:1}}/><Alert severity="info">The assigned assessment, recipients and existing scores are preserved.</Alert></>}
          {lesson&&<><TextField type="datetime-local" label="Lesson start (local time)" InputLabelProps={{shrink:true}} value={form.starts_at??''} onChange={e=>change('starts_at',e.target.value)}/><TextField type="number" label="Duration (minutes)" value={form.duration_minutes??30} onChange={e=>change('duration_minutes',e.target.value)} inputProps={{min:15,max:180,step:1}}/></>}
        </>}
      </Stack></DialogContent>
      <DialogActions><Button disabled={busy} onClick={()=>setDialog('')}>Cancel</Button><Button disabled={busy||(dialog==='edit'&&((classroom&&!form.name?.trim())||(assignment&&!form.title?.trim())))} color={dialog==='delete'?'error':'primary'} variant="contained" onClick={save}>{busy?'Saving…':dialog==='delete'?'Confirm deletion':'Save changes'}</Button></DialogActions>
    </Dialog>
  </Stack>;
}
