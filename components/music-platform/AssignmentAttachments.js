import React, { useState } from 'react';
import { Alert, Button, Stack, Typography } from '@mui/material';
import { musicApi } from '../../lib/musicGraciouslyApi';

export default function AssignmentAttachments({ assignmentId, teacher }) {
  const [rows,setRows] = useState([]);
  const [opened,setOpened] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const base = '/api/learning/assignment-attachments/' + assignmentId;
  async function load() {
    const {data} = await musicApi.get(base);
    setRows(data.attachments || []);
    setOpened(true);
  }
  async function run(action) {
    setBusy(true); setError('');
    try { await action(); }
    catch (e) { setError(typeof e?.response?.data?.detail === 'string' ? e.response.data.detail : 'Resources unavailable. Please retry.'); }
    finally { setBusy(false); }
  }
  async function upload(file) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf') || file.size > 5*1024*1024) { setError('Choose a PDF up to 5 MiB.'); return; }
    await run(async () => { const body = new FormData(); body.append('file',file); await musicApi.post(base,body); await load(); });
  }
  async function download(row) {
    await run(async () => {
      const {data} = await musicApi.get(base+'/'+row.id,{responseType:'blob'});
      const url = URL.createObjectURL(data);
      const link = document.createElement('a'); link.href=url; link.download=row.filename;
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url),1000);
    });
  }
  return <Stack spacing={1} sx={{ minWidth:0 }}>
    <Button disabled={busy} onClick={() => run(load)}>{opened ? 'Refresh exercise resources' : 'View exercise resources'}</Button>
    {error && <Alert severity="warning">{error}</Alert>}
    {opened && <>
      {!rows.length && <Typography variant="body2">No attached resources.</Typography>}
      {rows.map(row => <Stack key={row.id} direction={{xs:'column',sm:'row'}} alignItems={{sm:'center'}} spacing={1}>
        <Typography sx={{flex:1,minWidth:0,overflowWrap:'anywhere'}} variant="body2">{row.filename} · {Math.ceil(row.size_bytes/1024)} KB</Typography>
        <Button disabled={busy} onClick={() => download(row)}>Download</Button>
        {teacher && <Button color="error" disabled={busy} onClick={() => { if (window.confirm('Remove this resource?')) run(async () => { await musicApi.delete(base+'/'+row.id); await load(); }); }}>Remove</Button>}
      </Stack>)}
      {teacher && rows.length < 5 && <Button component="label" variant="outlined" disabled={busy}>Attach PDF
        <input hidden type="file" accept=".pdf,application/pdf" onChange={e => { const file=e.target.files?.[0]; e.target.value=''; upload(file); }} />
      </Button>}
      {teacher && <Typography variant="caption">Up to five PDFs, 5 MiB each.</Typography>}
    </>}
  </Stack>;
}
