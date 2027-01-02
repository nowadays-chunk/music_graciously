import React,{useEffect,useState} from 'react';
import Link from 'next/link';
import {Box,Button,Collapse,Drawer,Stack,Typography} from '@mui/material';

const leaf=(label,section,resource)=>({label,section,resource});
const branch=(label,children)=>({label,children});
const shared=[
  branch('Communication',[leaf('Private messages','messages','private'),leaf('Classroom conversations','messages','classroom')]),
  branch('Music production',[leaf('Generate music','tools','generation'),leaf('Transcribe audio','tools','transcription')]),
  branch('Preferences',[leaf('Notifications','settings','notifications'),leaf('Subscription','settings','subscription')])
];
const teacher=[
  branch('Workspace',[leaf('Overview','overview','summary'),leaf('Activity & reminders','overview','activity')]),
  branch('Teaching',[branch('Classrooms',[leaf('Manage classrooms','classrooms','manage'),leaf('Create classroom','classrooms','create'),leaf('Announcements','classrooms','announcement')]),branch('Learning content',[leaf('Published assignments','assignments','library'),leaf('Create assignment','assignments','create'),leaf('Manage tasks','tasks','library'),leaf('Create task','tasks','create')]),branch('Assessment',[leaf('Review queue','tasks','review'),leaf('Assessment results','results')]),leaf('Lesson calendar','calendar'),leaf('Learning analytics','progress')]),
  ...shared.slice(0,2),
  branch('Preferences',[...shared[2].children,leaf('Teacher payouts','settings','payouts')])
];
const student=[
  branch('My workspace',[leaf('Overview','overview','summary'),leaf('Activity & reminders','overview','activity')]),
  branch('My learning',[branch('Classrooms',[leaf('My classrooms','classrooms','mine'),leaf('Discover classrooms','classrooms','discover')]),branch('Assigned work',[leaf('All assignments','assignments'),leaf('To do','tasks')]),leaf('Lesson calendar','calendar'),branch('Practice lab',[leaf('Instrument studio','practice','instrument-studio'),leaf('Music theory','practice','theory-trainer'),leaf('Ear training','practice','ear-training'),leaf('Performance analysis','practice','audio-analysis'),leaf('Practice recording','practice','practice-recording'),branch('Practice journal',[leaf('Log practice','practice','log'),leaf('Practice history','practice','history')]),leaf('AI tutor','practice','tutor')]),branch('Progress',[leaf('Learning analytics','progress','analytics'),leaf('Practice recommendations','progress','coach')])]),
  ...shared
];
export const dashboardTree=role=>role==='teacher'?teacher:student;
export function dashboardLeaves(tree,parents=[]){return tree.flatMap(node=>node.children?dashboardLeaves(node.children,[...parents,node.label]):[{...node,parents}]);}
export function resolveDashboardLocation(role,query){
  const all=dashboardLeaves(dashboardTree(role));
  const section=typeof query.section==='string'?query.section:'overview';
  const resource=typeof query.resource==='string'?query.resource:role==='teacher'&&section==='tasks'?'review':'';
  const options=all.filter(n=>n.section===section);
  return options.find(n=>(n.resource||'')===resource)||options[0]||all[0];
}
function NavigationTree({nodes,role,active,onNavigate,depth=0}){
  return nodes.map(node=>node.children?<NavigationBranch key={node.label} node={node} role={role} active={active} onNavigate={onNavigate} depth={depth}/>:<Button key={node.label} component={Link} href={{pathname:'/dashboard/'+role,query:{section:node.section,...(node.resource?{resource:node.resource}:{})}}} onClick={onNavigate} aria-current={active.section===node.section&&active.resource===node.resource?'page':undefined} sx={{justifyContent:'flex-start',textAlign:'left',textTransform:'none',fontSize:'.86rem',fontWeight:active.section===node.section&&active.resource===node.resource?800:500,pl:1+depth*1.25,py:.75,minHeight:36,whiteSpace:'normal',color:'text.primary',bgcolor:active.section===node.section&&active.resource===node.resource?'#ffd400':'transparent',borderRadius:1}}>{node.label}</Button>);
}
function NavigationBranch({node,role,active,onNavigate,depth}){
  const contains=dashboardLeaves(node.children).some(n=>n.section===active.section&&n.resource===active.resource);
  const [open,setOpen]=useState(contains);
  useEffect(()=>{if(contains)setOpen(true);},[contains,active.section,active.resource]);
  return <Box>
    <Button fullWidth onClick={()=>setOpen(v=>!v)} aria-expanded={open} sx={{justifyContent:'space-between',textTransform:'none',fontSize:'.84rem',fontWeight:900,color:'text.primary',pl:1+depth*1.25,py:.75,minHeight:36}}>{node.label}<Box component="span" aria-hidden>{open?'−':'+'}</Box></Button>
    <Collapse in={open} unmountOnExit><Stack spacing={.25}><NavigationTree nodes={node.children} role={role} active={active} onNavigate={onNavigate} depth={depth+1}/></Stack></Collapse>
  </Box>;
}
export default function DashboardNavigation({role,active,children}){
  const [mobile,setMobile]=useState(false);
  const menu=<Box component="nav" aria-label="Dashboard navigation" sx={{p:1.5,minWidth:0}}>
    <Typography variant="overline" fontWeight={900} color="text.secondary" sx={{px:1}}>{role==='teacher'?'Teaching workspace':'Learning workspace'}</Typography>
    <Stack spacing={.5}><NavigationTree nodes={dashboardTree(role)} role={role} active={active} onNavigate={()=>setMobile(false)}/></Stack>
  </Box>;
  return <Box sx={{display:'grid',gridTemplateColumns:{xs:'minmax(0,1fr)',md:'224px minmax(0,1fr)'},gap:{xs:1.5,md:2.5},alignItems:'start',minWidth:0}}>
    <Box sx={{display:{xs:'none',md:'block'},position:'sticky',top:'calc(var(--mg-header-height, 88px) + 16px)',maxHeight:'calc(100dvh - var(--mg-header-height, 88px) - 32px)',overflowY:'auto',border:'1px solid',borderColor:'divider',borderRadius:2,bgcolor:'background.paper'}}>{menu}</Box>
    <Box sx={{minWidth:0,width:'100%'}}>
      <Button variant="outlined" onClick={()=>setMobile(true)} sx={{display:{xs:'inline-flex',md:'none'},mb:1.5,minHeight:44}}>☰ Dashboard menu</Button>
      <Drawer open={mobile} onClose={()=>setMobile(false)} PaperProps={{sx:{width:'min(88vw,320px)',pt:1}}}><Button onClick={()=>setMobile(false)} sx={{alignSelf:'flex-end',mr:1}}>Close menu</Button>{menu}</Drawer>
      <Typography variant="caption" color="text.secondary" sx={{display:'block',mb:1,overflowWrap:'anywhere'}}>{[...active.parents,active.label].join(' / ')}</Typography>
      <Box sx={{minWidth:0,'& .MuiPaper-root':{maxWidth:'100%',minWidth:0},'& .MuiCard-root':{maxWidth:'100%',minWidth:0,boxShadow:'none',borderWidth:'1px',borderRadius:2},'& .MuiCardContent-root':{p:{xs:1.5,sm:2},'&:last-child':{pb:2}},'& .MuiTypography-h4':{fontSize:{xs:'1.25rem',sm:'1.5rem'}},'& .MuiTypography-h5':{fontSize:'1.15rem'},'& .MuiTextField-root':{maxWidth:'100%'},'& .MuiButton-root':{textTransform:'none'},'& .MuiTypography-root':{overflowWrap:'anywhere'}}}>{children}</Box>
    </Box>
  </Box>;
}
