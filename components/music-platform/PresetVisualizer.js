import React,{useEffect,useRef,useState} from 'react';
import {Alert,Box,Button,Chip,Stack,Typography} from '@mui/material';

const NOTES=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const TUNINGS={guitar:['E','A','D','G','B','E'],bass:['E','A','D','G'],ukulele:['G','C','E','A'],violin:['G','D','A','E'],'double-bass':['E','A','D','G']};

export function ToneSequence({midi,label='Listen to interval'}){
  const context=useRef(null);
  const [error,setError]=useState('');
  useEffect(()=>()=>{context.current?.close().catch(()=>{});},[]);
  async function play(){
    try{
      if(context.current)await context.current.close();
      const Audio=window.AudioContext||window.webkitAudioContext;
      const ctx=new Audio();context.current=ctx;await ctx.resume();
      midi.forEach((note,i)=>{
        const osc=ctx.createOscillator(),gain=ctx.createGain(),at=ctx.currentTime+.06+i*.55;
        osc.type='sine';osc.frequency.value=440*2**((note-69)/12);
        gain.gain.setValueAtTime(.001,at);gain.gain.linearRampToValueAtTime(.16,at+.025);gain.gain.exponentialRampToValueAtTime(.001,at+.43);
        osc.connect(gain);gain.connect(ctx.destination);osc.start(at);osc.stop(at+.45);
      });
    }catch{setError('Audio playback unavailable.');}
  }
  return <Stack spacing={.5}><Button variant="outlined" onClick={play}>{label}</Button>{error&&<Typography color="error" variant="caption">{error}</Typography>}</Stack>;
}

export default function PresetVisualizer({visual}){
  if(!visual)return null;
  const {instrument,root,pattern,pitch_classes:classes,notes}=visual;
  const strings=TUNINGS[instrument];
  const midi=notes.map(n=>{const m=n.match(/^([A-G]#?)(-?\d+)$/);return m?(Number(m[2])+1)*12+NOTES.indexOf(m[1]):60;});
  return <Stack spacing={2} sx={{minWidth:0}}>
    <Typography variant="h6" fontWeight={900}>{root} {pattern.replaceAll('-',' ')} · {instrument}</Typography>
    <Stack direction="row" flexWrap="wrap" gap={1}>{notes.map((n,i)=><Chip key={i} label={n} color={n.replace(/-?\d+$/,'')===root?'primary':'default'}/>)}</Stack>
    {strings&&<Box sx={{overflowX:'auto',maxWidth:'100%'}}><Box sx={{minWidth:440,display:'grid',gridTemplateColumns:'repeat(13,minmax(28px,1fr))',gap:.5}}>
      {Array.from({length:13},(_,f)=><Typography key={'f'+f} textAlign="center" variant="caption">{f}</Typography>)}
      {[...strings].reverse().map((n,s)=>Array.from({length:13},(_,f)=>{const pitch=NOTES[(NOTES.indexOf(n)+f)%12];const hit=classes.includes(pitch);return <Box key={s+'-'+f} sx={{textAlign:'center',border:'1px solid',borderColor:'divider',borderRadius:.5,p:.5,minHeight:30,bgcolor:hit?(pitch===root?'primary.main':'action.selected'):'background.paper',color:hit&&pitch===root?'primary.contrastText':'text.primary'}}>{hit?pitch:'·'}</Box>;}))}
    </Box><Typography variant="caption">Pitch-class locations across the first 12 {['violin','double-bass'].includes(instrument)?'semitones (not physical frets)':'frets'}; choose comfortable positions.</Typography></Box>}
    {instrument==='piano'&&<Box sx={{display:'grid',gridTemplateColumns:'repeat(12,minmax(0,1fr))',gap:.25}}>
      {NOTES.map(n=><Box key={n} sx={{minHeight:n.includes('#')?58:86,border:'1px solid',borderColor:'divider',borderRadius:.5,display:'flex',justifyContent:'center',alignItems:'flex-end',pb:1,bgcolor:classes.includes(n)?(n===root?'primary.main':'#ffd400'):n.includes('#')?'#252525':'white',color:classes.includes(n)?(n===root?'primary.contrastText':'#111'):n.includes('#')?'white':'#111',fontSize:{xs:10,sm:14}}}>{n}</Box>)}
    </Box>}
    {['saxophone','trumpet'].includes(instrument)&&<Alert severity="info">Reference notes are in concert pitch. Use your instrument's transposition and fingering chart.</Alert>}
    <ToneSequence midi={midi} label="Listen to the pattern"/>
  </Stack>;
}
