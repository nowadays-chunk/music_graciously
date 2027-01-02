import React,{useEffect,useState} from 'react';
import {Alert,Button,MenuItem,Stack,TextField,Typography} from '@mui/material';
import {reviewAssignmentSubmission} from '../../lib/musicGraciouslyApi';

export default function TeacherAssessmentReview({submission,teacherId,onSaved}){
  const [rating,setRating]=useState(submission.rating??'');
  const [feedback,setFeedback]=useState(submission.teacher_feedback??'');
  const [decision,setDecision]=useState(submission.status==='returned'?'returned':'reviewed');
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
  useEffect(()=>{
    setRating(submission.rating??'');setFeedback(submission.teacher_feedback??'');
    setDecision(submission.status==='returned'?'returned':'reviewed');
    setError('');setNotice('');
  },[submission.id,submission.submitted_at,submission.rating,submission.teacher_feedback,submission.status]);
  const valid=Number.isInteger(Number(rating))&&Number(rating)>=1&&Number(rating)<=10;
  async function save(){
    if(!valid||busy||!teacherId||!submission.assignment_id)return;
    if(decision==='returned'&&!feedback.trim()){setError('Explain what the student should improve before returning this exercise.');return;}
    setBusy(true);setError('');setNotice('');
    try{
      const data=await reviewAssignmentSubmission(submission.assignment_id,submission.id,{
        teacher_id:teacherId,rating:Number(rating),teacher_feedback:feedback.trim(),status:decision
      });
      setNotice(decision==='returned'?'Returned to student for another attempt.':'Teacher evaluation saved.');
      try{await onSaved?.(data.submission);}catch{setError('Evaluation saved, but refreshing the results failed. Please refresh.');}
    }catch(e){setError(typeof e?.response?.data?.detail==='string'?e.response.data.detail:'Could not save your evaluation. Please retry.');}
    finally{setBusy(false);}
  }
  return <Stack spacing={1.5} sx={{minWidth:0,p:{xs:1.5,sm:2},border:'1px solid',borderColor:'divider',borderRadius:2}}>
    <Typography variant="subtitle1" fontWeight={900}>Teacher evaluation</Typography>
    <Typography variant="body2" color="text.secondary">Your rating is independent of the automatic assessment.</Typography>
    <Stack direction={{xs:'column',sm:'row'}} gap={1.5}>
      <TextField fullWidth select label="Rating out of 10" value={rating} onChange={e=>setRating(e.target.value)} disabled={busy}>
        {Array.from({length:10},(_,i)=><MenuItem key={i+1} value={i+1}>{i+1}/10</MenuItem>)}
      </TextField>
      <TextField fullWidth select label="Evaluation decision" value={decision} onChange={e=>setDecision(e.target.value)} disabled={busy}>
        <MenuItem value="reviewed">Complete review</MenuItem>
        <MenuItem value="returned">Return for improvement</MenuItem>
      </TextField>
    </Stack>
    <TextField fullWidth multiline minRows={2} label="Feedback and recommendations" value={feedback} onChange={e=>setFeedback(e.target.value)} inputProps={{maxLength:4000}} disabled={busy}/>
    {error&&<Alert severity="error">{error}</Alert>}
    {notice&&<Alert severity="success">{notice}</Alert>}
    <Button variant="contained" disabled={!valid||busy} onClick={save}>{busy?'Saving…':decision==='returned'?'Return exercise to student':'Save evaluation'}</Button>
  </Stack>;
}
