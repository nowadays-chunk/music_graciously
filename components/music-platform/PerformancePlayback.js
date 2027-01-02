import React,{useEffect,useRef,useState} from 'react';
import {Alert,Button,Stack,Typography} from '@mui/material';
import {musicApi} from '../../lib/musicGraciouslyApi';

export default function PerformancePlayback({assignmentId,attemptId}){
  const [url,setUrl]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const current=useRef(''),active=useRef(false);
  useEffect(()=>{active.current=true;return()=>{active.current=false;if(current.current)URL.revokeObjectURL(current.current);};},[]);
  async function load(){
    setBusy(true);setError('');
    try{
      const {data}=await musicApi.get('/api/learning/assignment-assessment/'+assignmentId+'/recordings/'+attemptId,{responseType:'blob'});
      if(!active.current)return;
      if(current.current)URL.revokeObjectURL(current.current);
      current.current=URL.createObjectURL(data);setUrl(current.current);
    }catch{if(active.current)setError('Recording unavailable, expired or removed by student.');}
    finally{if(active.current)setBusy(false);}
  }
  return <Stack spacing={1} sx={{minWidth:0}}>
    <Typography variant="subtitle2">Student performance</Typography>
    {!url&&<Button disabled={busy} onClick={load}>{busy?'Loading…':'Listen to recording'}</Button>}
    {url&&<audio controls src={url} style={{width:'100%',maxWidth:'100%'}}/>}
    {error&&<Alert severity="warning">{error}</Alert>}
  </Stack>;
}
