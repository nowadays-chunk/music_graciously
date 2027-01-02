import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Card, CardContent, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { createAssignment, musicApi, releaseClassroom } from '../../lib/musicGraciouslyApi';
import { LEARNING_INSTRUMENTS } from './InstrumentLearningStudio';

export default function TeacherLessonPlanner({ teacherId, classrooms = [], onRefresh, initialWorkType = 'exercise', initialLessonId = '' }) {
  const available = useMemo(() => classrooms.filter((item) => ['active','draft','unpublished'].includes(item.status)), [classrooms]);
  const [classroomId, setClassroomId] = useState('');
  const selectedClassroom = available.find(item => String(item.id) === String(classroomId));
  const [releasedId,setReleasedId] = useState('');
  const ready = selectedClassroom?.status === 'active' || (selectedClassroom && releasedId === String(selectedClassroom.id));
  useEffect(() => {
    if (!available.some(item=>String(item.id)===String(classroomId))) setClassroomId(String(available[0]?.id || ''));
  },[available,classroomId]);
  const [students, setStudents] = useState([]);
  const [targetStudent, setTargetStudent] = useState('');
  const [rosterReady, setRosterReady] = useState(false);
  useEffect(() => {
    let active = true;
    setStudents([]); setTargetStudent(''); setRosterReady(false);
    if (classroomId) musicApi.get('/api/platform/classrooms/' + classroomId + '/students').then(({data}) => { if (active) { setStudents(data.students || []); setRosterReady(true); } }).catch(() => {});
    return () => { active = false; };
  }, [classroomId]);
  const [lessonLinks,setLessonLinks]=useState(false);
  const [passMarkEnabled,setPassMarkEnabled]=useState(false);
  const [passMark,setPassMark]=useState(70);
  const [lessons,setLessons]=useState([]);
  const [lessonId,setLessonId]=useState('');
  const selectedLesson=lessons.find(l=>String(l.id)===lessonId && String(l.classroom_id)===classroomId);
  useEffect(()=>{
    if(!lessonLinks)return;
    let active=true;
    musicApi.get('/api/learning/lessons').then(({data})=>{if(active){const rows=(data.slots||[]).filter(l=>l.status==='booked'&&l.student_id);setLessons(rows);const initial=rows.find(l=>String(l.id)===initialLessonId);if(initial){setClassroomId(String(initial.classroom_id));setLessonId(String(initial.id));}}}).catch(()=>{});
    return()=>{active=false;};
  },[lessonLinks,initialLessonId]);
  const [catalog,setCatalog]=useState(null);
  const [preset,setPreset]=useState('memorization');
  const [root,setRoot]=useState('C');
  const [pattern,setPattern]=useState('major-scale');
  const presetActive=Boolean(catalog && preset!=='custom');
  const presetComponents={memorization:'memorization',theory:'theory-trainer','ear-interval':'ear-training',technical:'technical-training',rhythm:'rhythm-training',performance:'audio-analysis'};
  const [structured,setStructured] = useState(false);
  const [workType,setWorkType] = useState(initialWorkType);
  const [difficulty,setDifficulty] = useState('intermediate');
  const [minutes,setMinutes] = useState(15);
  const [questions,setQuestions] = useState([{prompt:'',options:['',''],answer:0}]);
  useEffect(() => {
    let active=true;
    musicApi.get('/api/learning/assignment-assessment/config').then(({data}) => {if(active){setStructured(data.enabled===true);setLessonLinks(data.lesson_links===true);setPassMarkEnabled(data.pass_mark===true);if(data.presets)musicApi.get('/api/learning/assignment-assessment/catalog').then(({data:values})=>{if(active)setCatalog(values);}).catch(()=>{});}}).catch(()=>{});
    return ()=>{active=false;};
  },[]);
  function updateQuestion(i,patch) {setQuestions(old=>old.map((q,j)=>i===j?{...q,...patch}:q));}
  const [componentKey, setComponentKey] = useState('instrument-studio');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [maxGrade, setMaxGrade] = useState(20);
  const [exerciseNotes, setExerciseNotes] = useState('C4, D4, E4, G4');
  const [instrument, setInstrument] = useState('guitar');
  const [exerciseType, setExerciseType] = useState('scale');
  const [exerciseTempo, setExerciseTempo] = useState(90);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  async function submit(event) {
    event.preventDefault();
    if (!teacherId || !classroomId || (!presetActive && !title.trim()) || !ready) return;
    const notes = exerciseNotes.split(',').map((note) => note.trim()).filter(Boolean);
    if (!presetActive && (!structured || workType === 'exercise') && (!notes.length || notes.length > 64 || notes.some((note) => !/^(C#|D#|F#|G#|A#|C|D|E|F|G|A|B)-?\d$/i.test(note)))) {
      setFeedback({ type: 'error', text: 'Enter 1–64 valid note names, such as E2, F#3 or C4.' });
      return;
    }
    if (!presetActive && (!structured || workType === 'exercise') && (!Number.isInteger(Number(exerciseTempo)) || Number(exerciseTempo) < 40 || Number(exerciseTempo) > 240)) {
      setFeedback({ type: 'error', text: 'Target tempo must be between 40 and 240 BPM.' });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      await createAssignment({
        teacher_id: teacherId,
        classroom_id: classroomId,
        component_key: presetActive?presetComponents[preset]:componentKey,
        ...(structured ? {work_type:presetActive&&workType==='quiz'&&['technical','rhythm','performance'].includes(preset)?'exercise':workType,difficulty,estimated_minutes:Number(minutes),assessment_spec:presetActive?{kind:'preset',mode:preset,root,pattern,instrument,tempo_bpm:Number(exerciseTempo),pass_mark:Number(passMark)}:workType==='quiz'?{kind:'quiz',questions,...(passMarkEnabled?{pass_mark:Number(passMark)}:{})}:workType==='exercise'?{kind:'performance',notes,tempo_bpm:Number(exerciseTempo),...(passMarkEnabled?{pass_mark:Number(passMark)}:{})}:{}} : {}),
        ...(selectedLesson ? {lesson_id:selectedLesson.id,target_student_id:selectedLesson.student_id} : targetStudent && rosterReady ? { target_student_id: targetStudent } : {}),
        title: title.trim() || (preset.replaceAll('-',' ')+' · '+root+' '+pattern.replaceAll('-',' ')),
        description: presetActive || (structured && workType !== 'exercise') ? description.trim() : `${description.trim()}\n\n<!--MUSIC_EXERCISE_V2:${encodeURIComponent(JSON.stringify({ instrument, exercise_type: exerciseType, notes, tempo_bpm: Number(exerciseTempo), pitch_reference: 'concert' }))}-->`,
        due_at: dueAt ? new Date(dueAt).toISOString() : null,
        max_grade: 10,
        status: 'published',
      });
      if (onRefresh) await onRefresh();
      setFeedback({ type: 'success', text: 'Assignment published to the selected recipient(s).' });
      setTitle('');
      setDescription('');
      setDueAt('');
      setMaxGrade(20);
      setExerciseNotes('C4, D4, E4, G4');
      setInstrument('guitar');
      setExerciseType('scale');
      setExerciseTempo(90);
    } catch (error) {
      setFeedback({ type: 'error', text: error?.response?.data?.detail || error.message || 'Could not publish this assignment.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card sx={{ border: '2px solid #252525', borderRadius: 3, boxShadow: '0 8px 24px rgba(20,20,20,.06)' }}>
      <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
        <Stack spacing={2} component="form" onSubmit={submit}>
          <div>
            <Typography variant="overline" fontWeight={900} letterSpacing={1.4} color="#8a5a00">TEACHER WORKSPACE</Typography>
            <Typography variant="h5" fontWeight={950}>Plan an instrument lesson</Typography>
            <Typography color="text.secondary" variant="body2">Publish a practice assignment for any of the eight supported instruments.</Typography>
          </div>
          {feedback && <Alert severity={feedback.type} onClose={() => setFeedback(null)}>{feedback.text}</Alert>}
          {available.length === 0 ? (
            <Alert severity="info">No saved classrooms available. Create one in the Classrooms tab, then refresh.</Alert>
          ) : (
            <>
              <TextField select required label="Classroom" value={classroomId} onChange={(e) => {setClassroomId(e.target.value);setLessonId('');}} fullWidth>
                {available.map((item) => <MenuItem key={item.id} value={String(item.id)}>{item.name}{item.status !== 'active' ? ' (unpublished)' : ''}</MenuItem>)}
              </TextField>
              {selectedClassroom && !ready && <Alert severity="info" action={<Button disabled={saving} onClick={async()=>{setSaving(true);try{const result=await releaseClassroom(classroomId);if(result.classroom?.status!=='active')throw new Error('Classroom not released');setReleasedId(String(classroomId));await onRefresh?.();}catch(e){setFeedback({type:'error',text:e?.response?.data?.detail||e.message});}finally{setSaving(false);}}}>Publish classroom</Button>}>This classroom is saved but not yet published. Publish it to assign student work.</Alert>}
              {lessonLinks && <TextField select label="Link to booked lesson (optional)" value={selectedLesson?lessonId:''} onChange={e=>setLessonId(e.target.value)}>
                <MenuItem value="">No linked lesson</MenuItem>
                {lessons.filter(l=>String(l.classroom_id)===classroomId).map(l=><MenuItem key={l.id} value={String(l.id)}>{new Date(l.starts_at).toLocaleString()} · Booked lesson</MenuItem>)}
              </TextField>}
              {selectedLesson && <Alert severity="info">Assigned privately to the booked student.</Alert>}
              {rosterReady && !selectedLesson && <TextField select label="Assign to" value={targetStudent} onChange={e => setTargetStudent(e.target.value)} fullWidth>
                <MenuItem value="">Entire classroom</MenuItem>
                {students.map(student => <MenuItem key={student.id} value={student.id}>{student.full_name || 'Student'}</MenuItem>)}
              </TextField>}
              <TextField required={!presetActive} label="Title (optional with preset)" placeholder={presetActive?root+" "+pattern.replaceAll("-"," "):""} value={title} onChange={(e) => setTitle(e.target.value)} inputProps={{ maxLength: 220 }} fullWidth />
              <TextField label="Learning goals and instructions (optional)" value={description} onChange={(e) => setDescription(e.target.value)} multiline minRows={3} fullWidth />
              {catalog && <>
                <TextField select label="Exercise template" value={preset} onChange={e=>setPreset(e.target.value)}>{catalog.modes.map(t=><MenuItem key={t} value={t}>{t.replaceAll("-"," ")}</MenuItem>)}<MenuItem value="custom">Custom exercise or questionnaire</MenuItem></TextField>
                {presetActive&&<>
                  <TextField select label="Instrument" value={instrument} onChange={e=>setInstrument(e.target.value)}>{LEARNING_INSTRUMENTS.map(t=><MenuItem key={t.id} value={t.id}>{t.label}</MenuItem>)}</TextField>
                  <TextField select label="Root note" value={root} onChange={e=>setRoot(e.target.value)}>{catalog.roots.map(t=><MenuItem key={t} value={t}>{t}</MenuItem>)}</TextField>
                  <TextField select label="Scale, chord or arpeggio" value={pattern} onChange={e=>setPattern(e.target.value)}>{catalog.patterns.map(t=><MenuItem key={t} value={t}>{t.replaceAll("-"," ")}</MenuItem>)}</TextField>
                  {["technical","rhythm","performance"].includes(preset)&&<TextField select label="Tempo (BPM)" value={exerciseTempo} onChange={e=>setExerciseTempo(e.target.value)}>{catalog.tempos.map(t=><MenuItem key={t} value={t}>{t}</MenuItem>)}</TextField>}
                </>}
              </>}
              {structured && <>
                <TextField select label="Work type" value={workType} onChange={e=>setWorkType(e.target.value)}>
                  {['assignment','task','exercise','quiz'].map(t=><MenuItem key={t} value={t}>{t}</MenuItem>)}
                </TextField>
                {passMarkEnabled && (presetActive || ['exercise','quiz'].includes(workType)) && <TextField select label="Passing score (%)" value={passMark} onChange={e=>setPassMark(e.target.value)}>{[50,60,70,75,80,90,100].map(t=><MenuItem key={t} value={t}>{t}%</MenuItem>)}</TextField>}
                <TextField select label="Difficulty" value={difficulty} onChange={e=>setDifficulty(e.target.value)}>
                  {['beginner','intermediate','advanced'].map(t=><MenuItem key={t} value={t}>{t}</MenuItem>)}
                </TextField>
                <TextField select label="Estimated minutes" value={minutes} onChange={e=>setMinutes(e.target.value)}>{[5,10,15,20,30,45,60,90,120].map(t=><MenuItem key={t} value={t}>{t} min</MenuItem>)}</TextField>
              </>}
              {!presetActive && <TextField select label="Learning component" value={componentKey} onChange={e => setComponentKey(e.target.value)} fullWidth>
                <MenuItem value="instrument-studio">Instrument studio</MenuItem>
                <MenuItem value="theory-trainer">Theory trainer</MenuItem>
                <MenuItem value="audio-analysis">Audio analysis</MenuItem>
                <MenuItem value="ear-training">Ear training</MenuItem>
                <MenuItem value="practice-recording">Practice recording</MenuItem>
                <MenuItem value="general">General assignment</MenuItem>
              </TextField>}
              {!presetActive && structured && workType==='quiz' && <Stack spacing={2}>
                {questions.map((q,i)=><Stack key={i} spacing={1} sx={{border:'1px solid #ccc',borderRadius:1,p:2}}>
                  <TextField required label={'Question '+(i+1)} value={q.prompt} onChange={e=>updateQuestion(i,{prompt:e.target.value})} />
                  {q.options.map((o,j)=><TextField required key={j} label={'Option '+(j+1)} value={o} onChange={e=>updateQuestion(i,{options:q.options.map((v,k)=>k===j?e.target.value:v)})} />)}
                  <TextField select label="Correct option" value={q.answer} onChange={e=>updateQuestion(i,{answer:Number(e.target.value)})}>{q.options.map((o,j)=><MenuItem key={j} value={j}>{j+1}</MenuItem>)}</TextField>
                  <Button disabled={q.options.length>=6} onClick={()=>updateQuestion(i,{options:[...q.options,'']})}>Add option</Button>
                  <Button disabled={questions.length===1} onClick={()=>setQuestions(old=>old.filter((_,j)=>j!==i))}>Remove question</Button>
                </Stack>)}
                <Button disabled={questions.length>=20} onClick={()=>setQuestions(old=>[...old,{prompt:'',options:['',''],answer:0}])}>Add question</Button>
              </Stack>}
              {!presetActive && (!structured || workType==='exercise') && <>
              <Typography variant="subtitle2" fontWeight={900}>Instrument-specific exercise target</Typography>
              <TextField select label="Instrument" value={instrument} onChange={(event) => setInstrument(event.target.value)} fullWidth>
                {LEARNING_INSTRUMENTS.map((item) => <MenuItem key={item.id} value={item.id}>{item.label}</MenuItem>)}
              </TextField>
              <TextField select label="Exercise type" value={exerciseType} onChange={(event) => setExerciseType(event.target.value)} fullWidth>
                <MenuItem value="technique">Technique</MenuItem><MenuItem value="scale">Scale</MenuItem><MenuItem value="arpeggio">Arpeggio / chord tones</MenuItem><MenuItem value="rhythm">Rhythm</MenuItem><MenuItem value="ear">Ear training</MenuItem>
              </TextField>
              <TextField label="Expected notes (one per beat)" value={exerciseNotes} onChange={(e) => setExerciseNotes(e.target.value)} helperText="Comma-separated sounding pitches in concert pitch, e.g. C4, D4, E4, G4." fullWidth />
              <TextField label="Target tempo (BPM)" type="number" value={exerciseTempo} onChange={(e) => setExerciseTempo(e.target.value)} inputProps={{ min: 40, max: 240 }} fullWidth />
              </>}
              <TextField label="Due date (optional)" type="datetime-local" value={dueAt} onChange={(e) => setDueAt(e.target.value)} InputLabelProps={{ shrink: true }} fullWidth />
              
              <Button type="submit" variant="contained" disabled={saving || !ready || !teacherId || !classroomId || (!presetActive && !title.trim())} sx={{ minHeight: 48, fontWeight: 900, bgcolor: '#242424' }}>{saving ? 'Publishing…' : 'Publish assignment'}</Button>
            </>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}
