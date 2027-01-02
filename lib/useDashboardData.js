import {useCallback,useEffect,useRef,useState} from 'react';
import {fetchTeacherDashboard,fetchStudentDashboard,fetchTeacherClassrooms,musicApi} from './musicGraciouslyApi';

const empty = {counts:{},analytics:{},classrooms:[],assignments:[],submissions:[],practiceSessions:[],messages:[],generationJobs:[],transcriptions:[]};
export default function useDashboardData(user,role) {
  const account=user?.id ? role+':'+user.id : '';
  const [state,setState]=useState({account:'',data:empty,loading:true,ready:false,error:''});
  const serial=useRef(0);
  const owner=useRef(account);
  owner.current=account;
  const refresh=useCallback(async()=>{
    if(!account)return;
    const seq=++serial.current;
    const valid=()=>owner.current===account&&serial.current===seq;
    setState(old=>old.account===account?{...old,loading:true,error:''}:{account,data:empty,loading:true,ready:false,error:''});
    try{
      const data=await (role==='teacher'?fetchTeacherDashboard(user.id):fetchStudentDashboard(user.id));
      if(!valid())return;
      if(!Array.isArray(data?.classrooms)||!Array.isArray(data?.assignments))throw new Error('Incomplete dashboard response');
      setState(old=>{
        const previous=old.account===account?old.data:empty;
        const unavailable=data.unavailableSections||[];
        const next={...empty,...data};
        for(const field of unavailable)if(Object.prototype.hasOwnProperty.call(previous,field))next[field]=previous[field];
        next.counts={...next.counts,[role+'_classrooms']:data.classrooms.length};
        return {account,data:next,loading:false,ready:true,error:unavailable.length?'Some supplementary data could not be refreshed: '+unavailable.join(', '):''};
      });
    }catch(error){
      if(!valid())return;
      const message=typeof error?.response?.data?.detail==='string'?error.response.data.detail:error.message;
      // Membership can still be recovered even when the complete workspace fails.
      try{
        const classrooms=role==='teacher'?await fetchTeacherClassrooms(user.id):(await musicApi.get('/api/platform/classrooms/my-enrollments')).data.classrooms;
        if(!valid())return;
        if(!Array.isArray(classrooms))throw new Error('Invalid membership response');
        setState(old=>({...old,account,loading:false,error:'Classrooms loaded, but the complete workspace is unavailable: '+message,data:{...old.data,classrooms,counts:{...old.data.counts,[role+'_classrooms']:classrooms.length}}}));
      }catch{
        if(valid())setState(old=>({...old,loading:false,error:'Could not load saved dashboard data: '+message}));
      }
    }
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
  const visible=state.account===account?state:{data:empty,loading:true,ready:false,error:''};
  return {dashboard:visible.data,dashboardLoading:visible.loading,dashboardError:visible.error,ready:visible.ready,loadDashboard:refresh,onClassroomSaved};
}
