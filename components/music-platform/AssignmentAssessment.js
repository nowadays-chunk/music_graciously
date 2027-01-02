import PresetVisualizer,{ToneSequence} from './PresetVisualizer';
import React,{useEffect,useRef,useState} from 'react';
import {Alert,Button,Chip,Checkbox,FormControlLabel,MenuItem,Stack,TextField,Typography} from '@mui/material';
import {musicApi} from '../../lib/musicGraciouslyApi';

async function wavFromRecording(blob) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) throw new Error('Audio conversion is unavailable. Upload a WAV instead.');
  const context = new Audio();
  try {
    const decoded = await context.decodeAudioData(await blob.arrayBuffer());
    const rate = Math.min(48000,Math.max(8000,decoded.sampleRate));
    const length = Math.min(Math.floor(decoded.duration*rate),rate*10);
    const bytes = new ArrayBuffer(44+length*2), view = new DataView(bytes);
    function write(offset,s){for(let i=0;i<s.length;i++)view.setUint8(offset+i,s.charCodeAt(i));}
    write(0,'RIFF'); view.setUint32(4,36+length*2,true); write(8,'WAVE'); write(12,'fmt ');
    view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);
    view.setUint32(24,rate,true);view.setUint32(28,rate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);
    write(36,'data');view.setUint32(40,length*2,true);
    const channels=Array.from({length:decoded.numberOfChannels},(_,i)=>decoded.getChannelData(i));
    for(let i=0;i<length;i++){
      const index=Math.min(decoded.length-1,Math.floor(i*decoded.sampleRate/rate));
      const sample=channels.reduce((sum,c)=>sum+c[index],0)/channels.length;
      view.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,sample))*32767),true);
    }
    return new Blob([bytes],{type:'audio/wav'});
  } finally {await context.close();}
}

export default function AssignmentAssessment({assignmentId,onAttempt,readOnly=false}){
  const [spec,setSpec]=useState(null),[result,setResult]=useState(null),[answers,setAnswers]=useState({}),[error,setError]=useState(''),[busy,setBusy]=useState(false),[recording,setRecording]=useState(false),[file,setFile]=useState(null);
  const [sharingAvailable,setSharingAvailable]=useState(false),[share,setShare]=useState(false),[recordings,setRecordings]=useState([]);
  const rec=useRef(null),stream=useRef(null),timer=useRef(null),mounted=useRef(false);
  const [memoryTest,setMemoryTest]=useState(false);
  const base='/api/learning/assignment-assessment/'+assignmentId;
  useEffect(()=>{
    mounted.current=true;
    let active=true;
    musicApi.get('/api/learning/assignment-assessment/config').then(async ({data})=>{
      if(!active||!data.recording_sharing)return;
      setSharingAvailable(true);
      const response=await musicApi.get(base+'/recordings');
      if(active)setRecordings(response.data.recordings||[]);
    }).catch(()=>{});
    musicApi.get(base).then(({data})=>{
      if(!active)return;
      setSpec(data.spec);
      const saved=data.latest?.result;
      if(saved){setResult(typeof saved==='string'?JSON.parse(saved):saved);onAttempt?.();}
    }).catch(()=>{if(active)setError('Could not load assessment.');});
    return ()=>{
      active=false;mounted.current=false;clearTimeout(timer.current);
      if(rec.current?.state==='recording')rec.current.stop();
      stream.current?.getTracks().forEach(t=>t.stop());
    };
  },[base]);
  async function record(){
    setBusy(true);setError('');setFile(null);
    try {
      if(!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)throw new Error('Microphone recording is not supported. Upload WAV instead.');
      const media=await navigator.mediaDevices.getUserMedia({audio:true});
      if(!mounted.current){media.getTracks().forEach(t=>t.stop());return;}
      stream.current=media;
      const recorder=new MediaRecorder(media),chunks=[];
      rec.current=recorder;
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      recorder.onstop=async()=>{
        clearTimeout(timer.current);media.getTracks().forEach(t=>t.stop());
        if(!mounted.current)return;
        setRecording(false);setBusy(true);
        try{const wav=await wavFromRecording(new Blob(chunks,{type:recorder.mimeType}));if(mounted.current)setFile(wav);}
        catch(e){if(mounted.current)setError(e.message||'Audio conversion failed.');}
        finally{if(mounted.current)setBusy(false);}
      };
      recorder.onerror=()=>{clearTimeout(timer.current);media.getTracks().forEach(t=>t.stop());if(mounted.current){setError('Recording failed.');setRecording(false);setBusy(false);}};
      recorder.start();setRecording(true);timer.current=setTimeout(()=>{if(recorder.state==='recording')recorder.stop();},9000);
    }catch(e){stream.current?.getTracks().forEach(t=>t.stop());setError(e.message||'Microphone permission failed.');}
    finally{if(mounted.current)setBusy(false);}
  }
  async function assess(){
    setBusy(true);setError('');
    try{
      let response;
      if(spec.kind==='quiz')response=await musicApi.post(base+'/quiz',{answers:spec.questions.map((_,i)=>Number(answers[i]))});
      else {const body=new FormData();body.append('file',file,'attempt.wav');body.append('share_recording',String(sharingAvailable&&share));response=await musicApi.post(base+'/performance',body,{timeout:60000});}
      setResult(response.data.result);onAttempt?.();
      if(response.data.audio_stored){setShare(false);try{const {data}=await musicApi.get(base+'/recordings');setRecordings(data.recordings||[]);}catch{}}
    }catch(e){setError(typeof e?.response?.data?.detail==='string'?e.response.data.detail:'Assessment failed. Please retry.');}
    finally{setBusy(false);}
  }
  return <Stack spacing={2} sx={{minWidth:0,p:2,border:'1px solid',borderColor:'divider',borderRadius:2}}>
    <Typography fontWeight={900}>Assigned assessment</Typography>
    {error&&<Alert severity="warning">{error}</Alert>}
    {!spec&&!error&&<Typography>Loading assessment…</Typography>}
    {spec?.visualizer && (spec.preset_mode!=='memorization'||!memoryTest) && <PresetVisualizer visual={spec.visualizer}/>}
    {!readOnly&&spec?.preset_mode==='memorization'&&!memoryTest&&<Button variant="contained" onClick={()=>{setAnswers({});setMemoryTest(true);}}>Hide pattern and test my memory</Button>}
    {!readOnly&&spec?.kind==='quiz'&&(spec.preset_mode!=='memorization'||memoryTest)&&spec.questions.map((q,i)=><Stack key={i} spacing={1}>
      {q.audio_midi&&<ToneSequence midi={q.audio_midi}/>}
      <TextField select label={q.prompt} value={answers[i]??''} onChange={e=>setAnswers(old=>({...old,[i]:e.target.value}))} disabled={busy}>
        {q.options.map((o,j)=><MenuItem key={j} value={j}>{o}</MenuItem>)}
      </TextField>
    </Stack>)}
    {!readOnly&&spec?.kind==='performance'&&<>
      <Typography>Target: {spec.notes.join(' · ')} · {spec.tempo_bpm} BPM</Typography>
      <Typography variant="caption">Record isolated notes for up to 9 seconds. Audio is sent for analysis. Saving and sharing is optional. Chords are not reliably assessed.</Typography>
      <Button disabled={busy} variant="outlined" onClick={()=>recording?rec.current?.stop():record()}>{recording?'Stop recording':'Record microphone'}</Button>
      <Button component="label" disabled={busy||recording}>Upload WAV<input hidden type="file" accept=".wav,audio/wav" onChange={e=>{setFile(e.target.files?.[0]||null);e.target.value='';}}/></Button>
      {file&&<Typography variant="caption">Recording ready for assessment.</Typography>}
      {sharingAvailable&&<FormControlLabel control={<Checkbox checked={share} onChange={e=>setShare(e.target.checked)} disabled={busy||recording}/>} label="Save this recording for my teacher (available for 30 days after upload)"/>}

    </>}
      {recordings.map(r=><Stack key={r.attempt_id} direction={{xs:'column',sm:'row'}} alignItems={{sm:'center'}} spacing={1}><Typography variant="body2">Shared recording · {new Date(r.created_at).toLocaleString()}</Typography><Button disabled={busy} onClick={async()=>{setBusy(true);try{await musicApi.delete(base+'/recordings/'+r.attempt_id);setRecordings(old=>old.filter(x=>x.attempt_id!==r.attempt_id));}catch{setError('Could not remove recording.');}finally{setBusy(false);}}}>Remove recording</Button></Stack>)}
    {!readOnly&&spec?.kind&&(spec.preset_mode!=='memorization'||memoryTest)&&<Button variant="contained" disabled={busy||recording||(spec.kind==='quiz'?spec.questions.some((_,i)=>answers[i]==null):!file)} onClick={assess}>Check my work</Button>}
    {result&&<>
      <Chip sx={{alignSelf:'flex-start'}} label={'Accuracy: '+(result.accuracy_percent??result.pitch_accuracy_percent)+'%'} />
      {result.passed!=null&&<Alert severity={result.passed?'success':'info'}>{result.passed?'Passed':'Needs more practice'} · {result.score_out_of_10}/10 · Passing score: {result.pass_mark}%</Alert>}
      {result.question_results?.map(q=><Typography key={q.index} variant="body2">Question {q.index}: {q.matched?'Correct':'Review needed'}</Typography>)}
      {result.correct!=null&&<Typography>{result.correct} / {result.total} correct answers</Typography>}
      {result.note_results?.map(n=><Typography key={n.index} variant="body2">{n.expected_note} → {n.detected_note||'Not detected'} · {n.matched?'Match':'Try again'}</Typography>)}
      {result.recommendations?.map((t,i)=><Typography key={i} variant="body2">{t}</Typography>)}
      <Alert severity="success">{readOnly?'Assessment result saved.':'Assessment result saved. Submit your assignment for teacher review.'}</Alert>
    </>}
  </Stack>;
}
