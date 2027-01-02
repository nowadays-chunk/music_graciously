import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Box, Button, Chip, LinearProgress, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material';
import { fetchEarTrainingProgress, saveEarTrainingAttempt } from '../../lib/musicGraciouslyApi';

const INSTRUMENTS = [['guitar','Guitar'],['piano','Piano'],['violin','Violin'],['bass','Bass'],['trumpet','Trumpet'],['saxophone','Saxophone'],['ukulele','Ukulele'],['double-bass','Double Bass']];
const INTERVALS = [{semitones:1,label:'Minor second'},{semitones:2,label:'Major second'},{semitones:3,label:'Minor third'},{semitones:4,label:'Major third'},{semitones:5,label:'Perfect fourth'},{semitones:7,label:'Perfect fifth'},{semitones:8,label:'Minor sixth'},{semitones:9,label:'Major sixth'},{semitones:12,label:'Octave'}];
const RHYTHMS = [{label:'Four even beats',beats:[1,1,1,1]},{label:'Long, short, short, long',beats:[1.5,.5,.5,1.5]},{label:'Short, short, long, long',beats:[.5,.5,1.5,1.5]},{label:'Long, short, long, short',beats:[1.5,.5,1.5,.5]},{label:'Two pairs of quick beats',beats:[.5,.5,.5,.5,1,1]}];
const shuffle = (a) => [...a].sort(() => Math.random() - .5);
const pick = (a) => a[Math.floor(Math.random()*a.length)];
function makeQuestion(type, level) {
  const pool = type === 'interval' ? INTERVALS.filter(x => level === 1 ? x.semitones <= 5 : level === 2 ? x.semitones <= 7 : level === 3 ? x.semitones <= 9 : true) : RHYTHMS.slice(0, level <= 1 ? 2 : level <= 3 ? 4 : 5);
  const target = pick(pool);
  const label = type === 'interval' ? target.label : target.label;
  const alternatives = shuffle(pool.filter(x => x.label !== label)).slice(0,3).map(x => x.label);
  return {type,target,answer:label,choices:shuffle([label,...alternatives])};
}
function playQuestion(question, instrument, tempo) {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) throw new Error('Audio playback is not supported in this browser.');
  const ctx = new Ctx(), beat = 60 / tempo;
  const wave = ['piano','ukulele'].includes(instrument) ? 'triangle' : ['violin','saxophone'].includes(instrument) ? 'sawtooth' : 'square';
  const tone = (hz, at, duration) => {
    const osc=ctx.createOscillator(), gain=ctx.createGain(); osc.type=wave; osc.frequency.setValueAtTime(hz,at);
    gain.gain.setValueAtTime(.0001,at); gain.gain.linearRampToValueAtTime(.11,at+.012); gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
    osc.connect(gain); gain.connect(ctx.destination); osc.start(at); osc.stop(at+duration);
  };
  let cursor=ctx.currentTime+.12;
  if(question.type==='interval') {
    const root=220+Math.floor(Math.random()*9)*12;
    tone(root,cursor,.3); tone(root*Math.pow(2,question.target.semitones/12),cursor+beat*.72,.34); cursor+=beat*1.3;
  } else {
    question.target.beats.forEach(d => { tone(660,cursor,Math.min(.2,beat*d*.72)); cursor+=beat*d; });
  }
  return {ctx,duration:Math.max(400,(cursor-ctx.currentTime)*1000+100)};
}
export default function RhythmIntervalTrainer() {
  const [type,setType]=useState('interval'), [instrument,setInstrument]=useState('piano'), [level,setLevel]=useState(1);
  const [questions,setQuestions]=useState([]), [index,setIndex]=useState(0), [answers,setAnswers]=useState([]);
  const [selected,setSelected]=useState(''), [feedback,setFeedback]=useState(''), [playing,setPlaying]=useState(false);
  const [saving,setSaving]=useState(false), [saved,setSaved]=useState(false), [error,setError]=useState(''), [progress,setProgress]=useState([]);
  const timer=useRef(null), started=useRef(0), current=questions[index], finished=questions.length>0&&index>=questions.length;
  const correct=useMemo(()=>answers.filter(x=>x.correct).length,[answers]);
  useEffect(()=>{let active=true;fetchEarTrainingProgress().then(x=>{if(active)setProgress(x.progress||[])}).catch(()=>{});return()=>{active=false;window.clearTimeout(timer.current)}},[]);
  function startSet(){setQuestions(Array.from({length:8},()=>makeQuestion(type,level)));setIndex(0);setAnswers([]);setSelected('');setFeedback('');setError('');setSaved(false);started.current=Date.now()}
  async function play(){if(!current||playing)return;try{const p=playQuestion(current,instrument,75+level*10);setPlaying(true);await p.ctx.resume();window.clearTimeout(timer.current);timer.current=window.setTimeout(()=>{p.ctx.close().catch(()=>{});setPlaying(false)},p.duration)}catch(e){setError(e.message||'Unable to play example.');setPlaying(false)}}
  function choose(choice){if(!current||answers[index])return;const ok=choice===current.answer;setSelected(choice);setFeedback(ok?'Correct — great listening.':'The correct answer is '+current.answer+'.');setAnswers(a=>[...a,{exercise_type:type,answer:choice,expected:current.answer,correct:ok,difficulty:level}])}
  async function finish(){if(saving||saved||answers.length!==questions.length)return;const rate=correct/questions.length,next=rate>=.875?Math.min(5,level+1):rate<=.375?Math.max(1,level-1):level;setSaving(true);setError('');try{await saveEarTrainingAttempt({exercise_type:type,instrument,difficulty:level,correct_count:correct,question_count:questions.length,duration_seconds:Math.max(0,Math.round((Date.now()-started.current)/1000)),answers,adaptive_level_before:level,adaptive_level_after:next});setLevel(next);setSaved(true);fetchEarTrainingProgress().then(x=>setProgress(x.progress||[])).catch(()=>{})}catch(e){setError(e.response?.data?.detail||'Could not save your score. Please retry.')}finally{setSaving(false)}}
  function next(){setIndex(x=>x+1);setSelected('');setFeedback('')}
  return <Paper sx={{mt:4,p:{xs:2,md:3},border:'3px solid var(--brutal-ink)',boxShadow:'6px 6px 0 var(--brutal-ink)'}}><Stack spacing={2}>
    <Box><Typography variant="overline" fontWeight={1000} color="primary">ADAPTIVE EAR TRAINING</Typography><Typography variant="h4" fontWeight={1000}>Rhythm & interval lab</Typography><Typography color="text.secondary">Listen, identify, and progress through five adaptive levels.</Typography></Box>
    <Stack direction={{xs:'column',sm:'row'}} spacing={2}>
      <TextField select label="Exercise" value={type} onChange={e=>{setType(e.target.value);setQuestions([])}}><MenuItem value="interval">Interval recognition</MenuItem><MenuItem value="rhythm">Rhythm dictation</MenuItem></TextField>
      <TextField select label="Instrument sound" value={instrument} onChange={e=>setInstrument(e.target.value)}>{INSTRUMENTS.map(([id,label])=><MenuItem key={id} value={id}>{label}</MenuItem>)}</TextField><Chip label={'Adaptive level '+level+'/5'} color="primary"/>
    </Stack>
    {questions.length===0?<Button variant="contained" onClick={startSet}>Start 8-question set</Button>:finished?<Stack spacing={2}><Typography variant="h5" fontWeight={900}>Set complete: {correct}/{questions.length}</Typography><LinearProgress variant="determinate" value={correct/questions.length*100}/><Typography>{saved?'Progress saved. Next level: '+level+'/5.':'Save your result to update your progress.'}</Typography><Button variant="contained" disabled={saving||saved} onClick={finish}>{saving?'Saving…':saved?'Progress saved':'Save result'}</Button><Button variant="outlined" onClick={startSet}>Practice another set</Button></Stack>:<Stack spacing={2}>
      <Stack direction="row" justifyContent="space-between"><Chip label={'Question '+(index+1)+'/8'}/><Chip label={type==='interval'?'Identify the interval':'Identify the rhythm'}/></Stack>
      <LinearProgress variant="determinate" value={index/8*100}/><Typography fontWeight={800}>{type==='interval'?'Listen to two notes and name their interval.':'Listen to the pulse pattern and choose the matching rhythm.'}</Typography>
      <Button variant="contained" onClick={play} disabled={playing}>{playing?'Playing…':'Play example'}</Button>
      <Box display="grid" gridTemplateColumns={{xs:'1fr',sm:'1fr 1fr'}} gap={1}>{current.choices.map(choice=><Button key={choice} variant={selected===choice?'contained':'outlined'} disabled={Boolean(answers[index])||playing} onClick={()=>choose(choice)}>{choice}</Button>)}</Box>
      {feedback&&<Alert severity={answers[index]?.correct?'success':'info'}>{feedback}</Alert>}
      <Button variant="contained" disabled={!answers[index]} onClick={index===7?()=>setIndex(8):next}>{index===7?'Finish set':'Next question'}</Button>
    </Stack>}
    {error&&<Alert severity="error">{error}</Alert>}
    {progress.length>0&&<Box><Typography fontWeight={900}>Saved practice history</Typography><Stack direction="row" gap={1} flexWrap="wrap">{progress.map(x=><Chip key={x.exercise_type} label={x.exercise_type+': '+x.accuracy_percent+'% · '+x.sessions+' sets'}/>)}</Stack></Box>}
  </Stack></Paper>;
}
