import React,{useEffect,useState} from 'react';
import {Alert,Box,Button,Card,CardContent,Chip,MenuItem,Stack,TextField,Typography} from '@mui/material';
import {musicApi} from '../../lib/musicGraciouslyApi';
import PerformancePlayback from './PerformancePlayback';
import TeacherAssessmentReview from './TeacherAssessmentReview';

export default function TeacherResults({userId,onRefresh}){
  const [rows,setRows]=useState([]),[status,setStatus]=useState('all'),[search,setSearch]=useState(''),[version,setVersion]=useState(0),[loading,setLoading]=useState(true),[error,setError]=useState('');
  useEffect(()=>{
    let active=true;setLoading(true);setError('');
    musicApi.get('/api/learning/assignment-assessment/teacher/results').then(({data})=>{if(active)setRows(data.results||[]);}).catch(()=>{if(active)setError('Could not load assessment results.');}).finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[userId,version]);
  const filtered=rows.filter(r=>(status==='all'||r.status===status)&&[r.student_name,r.classroom_name,r.assignment_title].some(v=>String(v||'').toLowerCase().includes(search.toLowerCase())));
  return <Stack spacing={2} sx={{minWidth:0}}>
    <Typography variant="h4" fontWeight={950}>Assessment results</Typography>
    <Typography color="text.secondary">Latest 100 submissions, including reviewed work. Automatic results and teacher ratings are distinct.</Typography>
    <Stack direction={{xs:'column',sm:'row'}} gap={1}><TextField fullWidth label="Search student, classroom or exercise" value={search} onChange={e=>setSearch(e.target.value)}/><TextField select label="Status" value={status} onChange={e=>setStatus(e.target.value)} sx={{minWidth:150}}>{['all','submitted','reviewed','returned'].map(s=><MenuItem key={s} value={s}>{s}</MenuItem>)}</TextField><Button disabled={loading} onClick={()=>setVersion(n=>n+1)}>Refresh</Button></Stack>
    {error&&<Alert severity="warning">{error}</Alert>}
    {loading&&<Typography>Loading results…</Typography>}
    {!loading&&!filtered.length&&!error&&<Alert severity="info">No matching submissions.</Alert>}
    {filtered.map(r=>{
      let a;try{a=typeof r.assessment_result==='string'?JSON.parse(r.assessment_result):r.assessment_result;}catch{}
      return <Card variant="outlined" key={r.id}><CardContent><Stack spacing={1.5}>
        <Typography variant="h6" fontWeight={900}>{r.student_name} · {r.assignment_title}</Typography>
        <Typography variant="body2">{r.classroom_name} · {new Date(r.submitted_at).toLocaleString()}</Typography>
        <Stack direction="row" flexWrap="wrap" gap={1}><Chip label={r.status}/>{a&&<Chip label={'Automatic: '+(a.score_out_of_10??((a.accuracy_percent??a.pitch_accuracy_percent??0)/10))+'/10'} color="primary"/>}{a?.passed!=null&&<Chip label={a.passed?'Passed':'Needs practice'} color={a.passed?'success':'default'}/>}<Chip label={r.rating==null?'Not rated':'Teacher: '+r.rating+'/10'}/></Stack>
        {a?.question_results?.map(q=><Typography key={q.index} variant="body2">Question {q.index}: {q.matched?'Correct':'Incorrect'}</Typography>)}
        {a?.note_results?.map((q,i)=><Typography key={i} variant="body2">{q.expected_note} → {q.detected_note||'Not detected'}</Typography>)}
        {r.assessment_audio_stored&&<PerformancePlayback assignmentId={r.assignment_id} attemptId={r.assessment_attempt_id}/>}
        {r.teacher_feedback&&<Typography sx={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{r.teacher_feedback}</Typography>}
        <TeacherAssessmentReview submission={r} teacherId={userId} onSaved={async saved=>{if(saved)setRows(old=>old.map(row=>row.id===r.id?{...row,...saved}:row));setVersion(n=>n+1);await onRefresh?.();}}/>
      </Stack></CardContent></Card>;
    })}
  </Stack>;
}
