export function localDateTime(value) {
  const d=new Date(value);
  if(!Number.isFinite(d.getTime()))return '';
  const pad=n=>String(n).padStart(2,'0');
  return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T'+pad(d.getHours())+':'+pad(d.getMinutes());
}
export function futureLocalStart(value) {
  if(!value)return null;
  const d=new Date(value);
  if(!Number.isFinite(d.getTime())||d.getTime()<=Date.now()||localDateTime(d)!==value)return null;
  return d.toISOString();
}
export function lessonError(error) {
  const detail=error?.response?.data?.detail;
  if(typeof detail==='string')return detail;
  if(Array.isArray(detail))return detail.map(d=>d.msg).join('; ');
  if(!error?.response)return 'Connection failed. The save may not have completed. Refresh the calendar before retrying.';
  return 'Lesson request failed (HTTP '+error.response.status+'). Please retry.';
}
