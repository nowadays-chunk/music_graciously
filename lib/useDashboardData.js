import {useCallback,useEffect,useRef,useState} from 'react';
import {fetchTeacherDashboard,fetchStudentDashboard,fetchTeacherClassrooms,musicApi} from './musicGraciouslyApi';

const empty={counts:{},analytics:{},classrooms:[],assignments:[],submissions:[],practiceSessions:[],messages:[],generationJobs:[],transcriptions:[]};
const initial=(account='')=>({account,data:empty,loading:true,ready:false,membershipReady:false,error:''});
const errorText=e=>typeof e?.response?.data?.detail==='string'?e.response.data.detail:e?.message||'Request failed';
export default function useDashboardData(user,role) {
  const account=user?.id?role+':'+user.id:'';
  const [state,setState]=useState(initial);
  const serial=useRef(0),owner=useRef(account);
  owner.current=account;
  const refresh=useCallback(async()=>{
    if(!account)return;
    const seq=++serial.current;
    const valid=()=>owner.current===account&&serial.current===seq;
    setState(old=>old.account===account?{...old,loading:true,error:''}:initial(account));
    const [workspace,membership]=await Promise.allSettled([
      role==='teacher'?fetchTeacherDashboard(user.id):fetchStudentDashboard(user.id),
      role==='teacher'?fetchTeacherClassrooms(user.id):musicApi.get('/api/platform/classrooms/my-enrollments').then(({data})=>data.classrooms)
    ]);
    if(!valid())return;
    const full=workspace.status==='fulfilled'&&Array.isArray(workspace.value?.classrooms)&&Array.isArray(workspace.value?.assignments);
    const owned=membership.status==='fulfilled'&&Array.isArray(membership.value);
    setState(old=>{
      const previous=old.account===account?old:initial(account);
      const data=full?{...empty,...workspace.value}:{...previous.data};
      const unavailable=full?(workspace.value.unavailableSections||[]):[];
      for(const field of unavailable)if(Object.prototype.hasOwnProperty.call(previous.data,field))data[field]=previous.data[field];
      // The dedicated membership query is authoritative, even when analytics
      // or other dashboard data are unavailable.
      if(owned)data.classrooms=membership.value;
      data.counts={...data.counts,[role+'_classrooms']:data.classrooms.length};
      const warnings=[];
      if(!full)warnings.push('Workspace unavailable: '+errorText(workspace.reason));
      if(!owned&&!full)warnings.push('Could not verify saved classrooms: '+errorText(membership.reason));
      if(unavailable.length)warnings.push('Some sections could not refresh: '+unavailable.join(', '));
      return {account,data,loading:false,ready:full||previous.ready,membershipReady:owned||full||previous.membershipReady,error:warnings.join('. ')};
    });
  },[account,role,user?.id]);
  useEffect(()=>{
    if(!account)return;
    refresh();
    const timer=setInterval(()=>{if(!document.hidden)refresh();},120000);
    const focus=()=>{if(!document.hidden)refresh();};
    window.addEventListener('focus',focus);
    return()=>{serial.current++;clearInterval(timer);window.removeEventListener('focus',focus);};
  },[account,refresh]);
  const onClassroomSaved=useCallback(classroom=>{
    if(!account||!classroom?.id)return;
    serial.current++;
    setState(old=>{
      if(old.account!==account)return old;
      const classrooms=[classroom,...old.data.classrooms.filter(c=>String(c.id)!==String(classroom.id))];
      return {...old,loading:false,data:{...old.data,classrooms,counts:{...old.data.counts,[role+'_classrooms']:classrooms.length}}};
    });
  },[account,role]);
  const onClassroomDeleted=useCallback(id=>{
    if(!account)return;
    serial.current++;
    setState(old=>{
      if(old.account!==account)return old;
      const classrooms=old.data.classrooms.filter(c=>String(c.id)!==String(id));
      return {...old,loading:false,data:{...old.data,classrooms,counts:{...old.data.counts,[role+'_classrooms']:classrooms.length}}};
    });
  },[account,role]);
  const visible=state.account===account?state:initial(account);
  return {dashboard:visible.data,dashboardLoading:visible.loading,dashboardError:visible.error,ready:visible.ready,membershipReady:visible.membershipReady,loadDashboard:refresh,onClassroomSaved,onClassroomDeleted};
}
