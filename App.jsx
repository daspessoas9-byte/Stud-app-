import React, { useEffect, useState } from 'react'
import {Flashcards,Quizzes,Notes,GeminiSettings,AIStudio} from './StudyTools'
import {
  BookOpen, CalendarDays, CheckSquare, Clock3, FileText, GraduationCap,
  LayoutDashboard, LogOut, Menu, Plus, Settings, Sparkles, Target, Timer,
  TrendingUp, X, ChevronRight, Sun, Trash2, Pencil, ImagePlus,
  ChevronLeft, Save, UserRound, Camera, Check, RotateCcw
} from 'lucide-react'

const STORE = 'studyspace-v3'
const emptyData = { accounts: {}, session: '', tasks: [], events: [], goals: [], notes: [], flashcards: [], quizzes: [], theme: 'beige', profiles: {}, workspaces: {} }
const readStore = () => {
  try {
    const current = localStorage.getItem(STORE)
    if (current) return { ...emptyData, ...JSON.parse(current) }
    const old = JSON.parse(localStorage.getItem('studyspace-v2') || localStorage.getItem('studyspace-v1') || '{}')
    return { ...emptyData, ...old, events: old.events || [], goals: old.goals || [], profiles: old.profiles || old.profile || {} }
  } catch { return emptyData }
}
const saveStore = value => localStorage.setItem(STORE, JSON.stringify(value))
const workspaceFields=['tasks','events','goals','notes','flashcards','quizzes','theme','focusMinutes','breakMinutes','focusSessions']
function getWorkspace(d,key) {
  if(d.workspaces?.[key]) return d.workspaces[key]
  const legacy=Object.keys(d.workspaces||{}).length===0
  return Object.fromEntries(workspaceFields.map(k=>[k,legacy?(d[k]??emptyData[k]):emptyData[k]]))
}
async function passwordHash(password,salt=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')) {
  if(!crypto.subtle)throw new Error('Abra o aplicativo em HTTPS ou localhost para criar a conta.')
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits'])
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(salt),iterations:210000,hash:'SHA-256'},key,256)
  return {salt,hash:Array.from(new Uint8Array(bits),b=>b.toString(16).padStart(2,'0')).join('')}
}
const dateISO = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
const today = () => dateISO()
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2,8)}`
const todayLabel = new Intl.DateTimeFormat('pt-BR', { weekday:'long', day:'numeric', month:'long' }).format(new Date())
const palettes = [['beige','Areia','#e8ddcb'],['sage','Sálvia','#dce7dc'],['lavender','Lavanda','#e7def4'],['rose','Rosé','#f0dfe0']]
const fileToData = (file, max = 1200000) => new Promise((resolve, reject) => {
  if (!file) return resolve('')
  if (!file.type.startsWith('image/')) return reject(new Error('Escolha uma imagem.'))
  if (file.size > max) return reject(new Error('A imagem precisa ter até 1,2 MB.'))
  const reader = new FileReader()
  reader.onload = () => resolve(String(reader.result))
  reader.onerror = () => reject(new Error('Não foi possível ler a imagem.'))
  reader.readAsDataURL(file)
})

function Auth({ onLogin }) {
  const [mode,setMode] = useState(()=>Object.keys(readStore().accounts||{}).length?'login':'register')
  const [name,setName] = useState('')
  const [username,setUsername] = useState('')
  const [email,setEmail] = useState('')
  const [password,setPassword] = useState('')
  const [confirm,setConfirm] = useState('')
  const [goal,setGoal] = useState('Organizar meus estudos')
  const [error,setError] = useState('')
  const [loading,setLoading] = useState(false)
  const submit = async e => {
    e.preventDefault()
    if (loading) return
    const data = readStore(), key = username.trim().toLowerCase()
    if ((mode==='register'&&!/^[a-z0-9._-]{3,32}$/.test(key)) || !key || ['__proto__','constructor','prototype'].includes(key) || password.length < 4) return setError('Use um usuário de 3 a 32 letras, números, pontos ou traços e uma senha válida.')
    if(mode==='register'){
      if(!name.trim())return setError('Preencha seu nome.')
      if(password.length<8)return setError('Use uma senha de pelo menos 8 caracteres.')
      if(password!==confirm)return setError('As senhas não coincidem.')
      if(data.accounts[key])return setError('Este usuário já existe neste navegador.')
    }
    setLoading(true);setError('')
    try {
      if(mode==='register'){
        const secret=await passwordHash(password)
        data.accounts[key]={name:name.trim(),username:username.trim(),email:email.trim(),...secret,goal}
        data.profiles[key]={name:name.trim(),email:email.trim(),bio:'',photo:'',goal}
      }else{
        const account=data.accounts[key]
        if(!account)throw new Error('Usuário ou senha incorretos.')
        if(account.hash){
          if((await passwordHash(password,account.salt)).hash!==account.hash)throw new Error('Usuário ou senha incorretos.')
        }else{
          if(account.password!==password)throw new Error('Usuário ou senha incorretos.')
          Object.assign(account,await passwordHash(password));delete account.password
        }
      }
      data.workspaces={...(data.workspaces||{}),[key]:getWorkspace(data,key)}
      data.session=data.accounts[key].username
      saveStore(data);onLogin(data.session)
    }catch(err){setError(err.message||'Não foi possível entrar.');setLoading(false)}
  }
  return <main className="auth-shell">
    <section className="auth-art"><div className="brand"><span className="brand-mark">S</span><span>StudySpace</span></div><div className="art-copy"><span className="eyebrow">SEU ESPAÇO, SEU RITMO</span><h1>Um lugar para<br/><em>suas ideias</em><br/>ganharem forma.</h1><p>Organize seus estudos, acompanhe seu progresso e transforme pequenos passos em grandes conquistas.</p></div><div className="art-note"><Sparkles size={16}/> Um dia de cada vez.</div><div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/></section>
    <section className="auth-panel"><form className="auth-card" onSubmit={submit}>
      <span className="eyebrow">BEM-VINDO AO STUDYSPACE</span><h2>{mode==='login'?'Que bom ter você de volta.':'Crie seu espaço.'}</h2><p className="muted">{mode==='login'?'Entre para continuar de onde parou.':'Conte um pouco sobre seus objetivos.'}</p>
      {mode==='register'&&<><label>Nome completo<input value={name} onChange={e=>setName(e.target.value)} placeholder="Seu nome"/></label><label>E-mail (opcional)<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="voce@email.com"/></label></>}
      <label>Nome de usuário<input autoComplete="username" value={username} onChange={e=>setUsername(e.target.value)} placeholder="Escolha um usuário"/></label>
      <label>Senha<input type="password" autoComplete={mode==='login'?'current-password':'new-password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Sua senha"/></label>
      {mode==='register'&&<><label>Confirme sua senha<input type="password" value={confirm} onChange={e=>setConfirm(e.target.value)} placeholder="Digite novamente"/></label><label>Meu objetivo principal<select value={goal} onChange={e=>setGoal(e.target.value)}><option>Organizar meus estudos</option><option>Preparar-me para provas</option><option>Aprender idiomas</option><option>Criar uma rotina de estudos</option></select></label></>}
      {error&&<p className="form-error">{error}</p>}
      <button className="primary-btn full" disabled={loading}>{loading?<><span className="spinner"/> Preparando seu espaço...</>:<>{mode==='login'?'Entrar na minha conta':'Criar minha conta'} <ChevronRight size={17}/></>}</button>
      <p className="switch-auth">{mode==='login'?'Ainda não tem uma conta?':'Já tem uma conta?'} <button type="button" disabled={loading} onClick={()=>{setMode(mode==='login'?'register':'login');setError('')}}>{mode==='login'?'Criar conta':'Fazer login'}</button></p><div className="auth-foot">Seus dados desta versão ficam salvos neste navegador.</div>
    </form></section>
    {loading&&<div className="loading-screen"><div className="loading-mark">S</div><strong>Preparando seu espaço...</strong><span>Seu próximo passo começa aqui.</span><div className="loading-track"><i/></div></div>}
  </main>
}

const navItems = [
  {id:'home',label:'Visão geral',icon:LayoutDashboard,group:'workspace'},
  {id:'tasks',label:'Tarefas',icon:CheckSquare,group:'workspace'},
  {id:'calendar',label:'Calendário',icon:CalendarDays,group:'workspace'},
  {id:'goals',label:'Metas',icon:Target,group:'workspace'},
  {id:'timer',label:'Timer de foco',icon:Timer,group:'workspace'},
  {id:'flashcards',label:'Flashcards',icon:BookOpen,group:'learning'},
  {id:'quiz',label:'Quiz',icon:GraduationCap,group:'learning'},
  {id:'notes',label:'Anotações',icon:FileText,group:'learning'},
  {id:'ai',label:'Estúdio IA',icon:Sparkles,group:'learning'},
  {id:'settings',label:'Configurações',icon:Settings,group:'other'}
]
const pageTitles = {home:'Visão geral',tasks:'Minhas tarefas',calendar:'Calendário',goals:'Minhas metas',timer:'Timer de foco',flashcards:'Flashcards',quiz:'Meus quizzes',notes:'Anotações e resumos',ai:'Estúdio IA',settings:'Configurações'}

export function App(){
  const [user,setUser]=useState(()=>{const d=readStore();return d.session&&d.accounts[d.session.toLowerCase()]?d.session:''})
  return user?<Workspace key={user.toLowerCase()} user={user} onLogout={()=>setUser('')}/>:<Auth onLogin={setUser}/>
}
function Workspace({user,onLogout}) {
  const [initial]=useState(()=>{const d=readStore();return {...d,...getWorkspace(d,user.toLowerCase())}})
  const [config,setConfig]=useState({key:'',model:''})
  const [aiKind,setAIKind]=useState('flashcards')
  const openAI=kind=>{setAIKind(kind);setPage('ai')}
  const [storageError,setStorageError]=useState('')
  const [page,setPage] = useState('home')
  const [mobileOpen,setMobileOpen] = useState(false)
  const [tasks,setTasks] = useState(initial.tasks || [])
  const [events,setEvents] = useState(initial.events || [])
  const [goals,setGoals] = useState(initial.goals || [])
  const [notes,setNotes] = useState(initial.notes || [])
  const [flashcards,setFlashcards] = useState(initial.flashcards || [])
  const [quizzes,setQuizzes] = useState(initial.quizzes || [])
  const [theme,setTheme] = useState(initial.theme || 'beige')
  const [profiles,setProfiles] = useState(initial.profiles || {})
  const [seconds,setSeconds] = useState((initial.focusMinutes||25)*60)
  const [phase,setPhase]=useState('focus')
  const [focusSessions,setFocusSessions]=useState(initial.focusSessions||0)
  const [endsAt,setEndsAt]=useState(null)
  const [focusMinutes,setFocusMinutes] = useState(initial.focusMinutes||25)
  const [breakMinutes,setBreakMinutes] = useState(initial.breakMinutes||5)
  const [running,setRunning] = useState(false)
  const [taskForm,setTaskForm] = useState({title:'',date:today(),time:'',color:'sand'})
  const [editingTask,setEditingTask] = useState('')
  const [eventForm,setEventForm] = useState({title:'',date:today(),time:'',color:'sage',description:''})
  const [editingEvent,setEditingEvent] = useState('')
  const [goalForm,setGoalForm] = useState({title:'',target:'',deadline:today()})
  const [editingGoal,setEditingGoal] = useState('')
  const [profileForm,setProfileForm] = useState({name:'',email:'',bio:'',photo:''})
  const [settingsMessage,setSettingsMessage] = useState('')
  const [backupMessage,setBackupMessage]=useState('')

  const profile = profiles[user.toLowerCase()] || {name:user,email:'',bio:'',photo:''}
  useEffect(() => { if (!user) return; setProfileForm({name:profile.name||user,email:profile.email||'',bio:profile.bio||'',photo:profile.photo||''}) }, [user])
  useEffect(() => {
    try {
      const d=readStore()
      const key=user.toLowerCase()
      const workspace={tasks,events,goals,notes,flashcards,quizzes,theme,focusMinutes,breakMinutes,focusSessions}
      const next={...d,session:user,workspaces:{...d.workspaces,[key]:workspace},profiles};workspaceFields.forEach(k=>delete next[k]);saveStore(next)
      setStorageError('')
    }catch{setStorageError('O armazenamento do navegador está cheio ou bloqueado. Exporte uma cópia antes de fechar a página.')}
  },[user,tasks,events,goals,notes,flashcards,quizzes,theme,profiles,focusMinutes,breakMinutes,focusSessions])
  useEffect(() => {
    if(!running||!endsAt)return
    const tick=()=>{
      const left=Math.max(0,Math.ceil((endsAt-Date.now())/1000))
      setSeconds(left)
      if(!left){setRunning(false);setEndsAt(null);if(phase==='focus')setFocusSessions(n=>n+1)}
    }
    const id=setInterval(tick,250);tick();return()=>clearInterval(id)
  },[running,endsAt,phase])
  const resetTimer=(nextPhase=phase,minutes=nextPhase==='focus'?focusMinutes:breakMinutes)=>{setRunning(false);setEndsAt(null);setPhase(nextPhase);setSeconds(minutes*60)}
  const toggleTimer=()=>{if(running){setRunning(false);setEndsAt(null)}else{const duration=seconds||((phase==='focus'?focusMinutes:breakMinutes)*60);setSeconds(duration);setEndsAt(Date.now()+duration*1000);setRunning(true)}}
  const completed=tasks.filter(t=>t.done).length
  const pending=tasks.filter(t=>!t.done)
  const percent=tasks.length?Math.round(completed/tasks.length*100):0
  const timeText=`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`
  const currentKey=user.toLowerCase()
  const updateProfile = e => {
    e.preventDefault()
    const d=readStore(), old=d.accounts[currentKey]||{}
    const updated={...profiles,[currentKey]:{...profileForm}}
    d.accounts[currentKey]={...old,name:profileForm.name, email:profileForm.email}
    d.profiles=updated; saveStore({...d,profiles:updated})
    setProfiles(updated); setSettingsMessage('Perfil atualizado.')
  }
  const handleProfilePhoto = async e => { try { const photo=await fileToData(e.target.files?.[0]);setProfileForm(p=>({...p,photo})) } catch(err){alert(err.message)} }
  const saveTask = e => {
    e.preventDefault()
    if(!taskForm.title.trim())return
    const item={...(tasks.find(t=>t.id===editingTask)||{}),id:editingTask||uid(),title:taskForm.title.trim(),date:taskForm.date,time:taskForm.time,color:taskForm.color,done:tasks.find(t=>t.id===editingTask)?.done||false}
    setTasks(editingTask?tasks.map(t=>t.id===editingTask?item:t):[...tasks,item])
    setTaskForm({title:'',date:today(),time:'',color:'sand'});setEditingTask('')
  }
  const editTask=t=>{setEditingTask(t.id);setTaskForm({title:t.title,date:t.date||today(),time:t.time||'',color:t.color||'sand'})}
  const saveEvent = e => {
    e.preventDefault();if(!eventForm.title.trim())return
    const item={...eventForm,id:editingEvent||uid(),title:eventForm.title.trim()}
    setEvents(editingEvent?events.map(x=>x.id===editingEvent?item:x):[...events,item])
    setEventForm({title:'',date:today(),time:'',color:'sage',description:''});setEditingEvent('')
  }
  const editEvent=x=>{setEditingEvent(x.id);setEventForm({title:x.title,date:x.date||today(),time:x.time||'',color:x.color||'sage',description:x.description||''})}
  const saveGoal = e => {
    e.preventDefault();if(!goalForm.title.trim()||!Number(goalForm.target)||Number(goalForm.target)<1)return
    const old=goals.find(g=>g.id===editingGoal)
    const item={id:editingGoal||uid(),title:goalForm.title.trim(),target:Number(goalForm.target),progress:old?.progress||0,deadline:goalForm.deadline}
    setGoals(editingGoal?goals.map(g=>g.id===editingGoal?item:g):[...goals,item])
    setGoalForm({title:'',target:'',deadline:today()});setEditingGoal('')
  }
  const saveAI=result=>{
    const subject=result.subject||'Geral',topic=result.topic||result.title
    if(result.kind==='flashcards')setFlashcards(p=>[...p,...result.cards.map(c=>({...c,id:uid(),subject,topic,image:''}))])
    else if(result.kind==='quiz')setQuizzes(p=>[...p,{id:uid(),title:result.title,subject,topic,questions:result.questions.map(q=>({...q,id:uid()}))}])
    else setNotes(p=>[...p,{id:uid(),title:result.title,text:result.text,subject,topic,date:today(),kind:result.kind}])
  }
  const exportData=()=>{
    const blob=new Blob([JSON.stringify({version:4,tasks,events,goals,notes,flashcards,quizzes,theme,focusMinutes,breakMinutes,focusSessions},null,2)],{type:'application/json'})
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='StudySpace-backup-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  const importData=async e=>{
    const file=e.target.files?.[0];e.target.value='';if(!file)return
    try{
      if(file.size>12*1024*1024)throw new Error('O backup precisa ter até 12 MB.')
      const d=JSON.parse(await file.text())
      if(d.version!==4||!['tasks','events','goals','notes','flashcards','quizzes'].every(k=>Array.isArray(d[k])&&d[k].every(v=>v&&typeof v==='object'&&typeof v.id==='string')))throw new Error('Escolha um backup válido do StudySpace V4.')
      if(!d.flashcards.every(c=>typeof c.front==='string'&&typeof c.back==='string')||!d.notes.every(n=>typeof n.text==='string')||!d.quizzes.every(q=>typeof q.title==='string'&&Array.isArray(q.questions)&&q.questions.length&&q.questions.every(x=>typeof x.text==='string'&&Array.isArray(x.options)&&x.options.length===4&&x.options.every(v=>typeof v==='string')&&Number.isInteger(x.correct)&&x.correct>=0&&x.correct<4)))throw new Error('Há materiais inválidos no backup.')
      if(!confirm('Restaurar o backup vai substituir os dados atuais deste perfil. Continuar?'))return
      setTasks(d.tasks);setEvents(d.events);setGoals(d.goals);setNotes(d.notes);setFlashcards(d.flashcards);setQuizzes(d.quizzes)
      if(palettes.some(([id])=>id===d.theme))setTheme(d.theme)
      const f=Math.max(1,Math.min(180,Number(d.focusMinutes)||25)),b=Math.max(1,Math.min(60,Number(d.breakMinutes)||5))
      setFocusMinutes(f);setBreakMinutes(b);setFocusSessions(Math.max(0,Number(d.focusSessions)||0));resetTimer('focus',f)
      setBackupMessage('Backup restaurado.')
    }catch(err){setBackupMessage(err.message||'Não foi possível importar o backup.')}
  }
  const logout=()=>{try{const d=readStore();saveStore({...d,session:''});onLogout()}catch{setStorageError('Não foi possível sair. Verifique o armazenamento.')}}
  return <div className={`app theme-${theme}`}>
    <aside className={`sidebar ${mobileOpen?'open':''}`}>
      <div className="brand side-brand"><span className="brand-mark">S</span><span>StudySpace</span><button className="mobile-close icon-btn" onClick={()=>setMobileOpen(false)}><X size={18}/></button></div>
      <button className="workspace-pill profile-shortcut" onClick={()=>{setPage('settings');setMobileOpen(false)}}><div className="avatar">{profile.photo?<img src={profile.photo} alt=""/>:profile.name?.slice(0,1).toUpperCase()}</div><div><b>{profile.name||user}</b><small>Editar meu perfil</small></div><Pencil size={14}/></button>
      <nav>{['workspace','learning','other'].map(g=><React.Fragment key={g}><small className={`nav-caption ${g!=='workspace'?'second':''}`}>{g==='workspace'?'WORKSPACE':g==='learning'?'APRENDIZADO':'PREFERÊNCIAS'}</small>{navItems.filter(i=>i.group===g).map(i=><NavButton key={i.id} item={i} active={page===i.id} onClick={()=>{setPage(i.id);setMobileOpen(false)}}/>)}</React.Fragment>)}</nav>
      <div className="sidebar-bottom"><button className="nav-button logout" onClick={logout}><LogOut size={17}/> Sair da conta</button></div>
    </aside>
    {mobileOpen&&<div className="scrim" onClick={()=>setMobileOpen(false)}/>}
    <main className="main-area">
      <header className="topbar"><button className="icon-btn mobile-menu" onClick={()=>setMobileOpen(true)}><Menu size={20}/></button><div className="breadcrumbs">Meu espaço <span>/</span> <b>{pageTitles[page]}</b></div><div className="top-actions"><span className="date-chip"><Sun size={15}/>{todayLabel}</span><button className="top-profile" onClick={()=>setPage('settings')}><span className="avatar small-avatar">{profile.photo?<img src={profile.photo} alt=""/>:profile.name?.slice(0,1).toUpperCase()}</span><span>{profile.name||user}</span><Pencil size={13}/></button></div></header>
      <div className="page-content">{storageError&&<div className="panel form-error" role="alert">{storageError} <button className="secondary-btn" onClick={exportData}>Exportar cópia</button></div>}
        {page==='home'&&<Dashboard user={profile.name||user} tasks={tasks} pending={pending} completed={completed} percent={percent} goals={goals} setPage={setPage} cards={flashcards} quizzes={quizzes} focusSessions={focusSessions} toggleTask={id=>setTasks(tasks.map(t=>t.id===id?{...t,done:!t.done}:t))}/>}
        {page==='tasks'&&<section><PageHeading eyebrow="ORGANIZE SEU DIA" title="Minhas tarefas" desc="Escolha quando fazer cada coisa. Suas tarefas não aparecem no calendário."/>
          <form className="panel editor-form" onSubmit={saveTask}><h3>{editingTask?'Editar tarefa':'Adicionar tarefa'}</h3><label>O que você precisa fazer?<input value={taskForm.title} onChange={e=>setTaskForm({...taskForm,title:e.target.value})} placeholder="Ex.: Revisar matemática..." required/></label><div className="form-grid"><label>Data<input type="date" value={taskForm.date} onChange={e=>setTaskForm({...taskForm,date:e.target.value})} required/></label><label>Horário (opcional)<input type="time" value={taskForm.time} onChange={e=>setTaskForm({...taskForm,time:e.target.value})}/></label></div><ColorPicker value={taskForm.color} onChange={color=>setTaskForm({...taskForm,color})}/><div className="form-actions"><button className="primary-btn"><Save size={15}/>{editingTask?'Salvar alterações':'Adicionar tarefa'}</button>{editingTask&&<button type="button" className="secondary-btn" onClick={()=>{setEditingTask('');setTaskForm({title:'',date:today(),time:'',color:'sand'})}}>Cancelar</button>}</div></form>
          <div className="panel task-list">{tasks.length===0?<Empty icon={CheckSquare} title="Nenhuma tarefa por aqui" text="Adicione uma tarefa para começar."/>:tasks.map(t=><div className="task-row" key={t.id}><button className={`check ${t.done?'checked':''}`} onClick={()=>setTasks(tasks.map(x=>x.id===t.id?{...x,done:!x.done}:x))}>{t.done?'✓':''}</button><span className={`task-color-dot ${t.color||'sand'}`}/><span className={t.done?'done':''}>{t.title}<small className="task-meta">{formatDate(t.date)} {t.time&&` · ${t.time}`}</small></span><small>{t.done?'Concluída':'Pendente'}</small><button className="icon-btn" title="Editar tarefa" onClick={()=>editTask(t)}><Pencil size={15}/></button><button className="icon-btn danger" title="Excluir tarefa" onClick={()=>setTasks(tasks.filter(x=>x.id!==t.id))}><Trash2 size={15}/></button></div>)}</div>
        </section>}
        {page==='calendar'&&<Calendar events={events} setEvents={setEvents} eventForm={eventForm} setEventForm={setEventForm} editingEvent={editingEvent} setEditingEvent={setEditingEvent} saveEvent={saveEvent} editEvent={editEvent}/>}
        {page==='goals'&&<section><PageHeading eyebrow="DIREÇÃO E CONSISTÊNCIA" title="Minhas metas" desc="Defina objetivos claros e acompanhe seu avanço."/><form className="panel editor-form" onSubmit={saveGoal}><h3>{editingGoal?'Editar meta':'Criar uma meta'}</h3><label>Qual é seu objetivo?<input value={goalForm.title} onChange={e=>setGoalForm({...goalForm,title:e.target.value})} placeholder="Ex.: Estudar inglês todos os dias" required/></label><div className="form-grid"><label>Meta total (dias, páginas, sessões...)<input type="number" min="1" value={goalForm.target} onChange={e=>setGoalForm({...goalForm,target:e.target.value})} placeholder="Ex.: 30" required/></label><label>Prazo<input type="date" value={goalForm.deadline} onChange={e=>setGoalForm({...goalForm,deadline:e.target.value})}/></label></div><div className="form-actions"><button className="primary-btn"><Plus size={15}/>{editingGoal?'Salvar meta':'Criar meta'}</button>{editingGoal&&<button type="button" className="secondary-btn" onClick={()=>{setEditingGoal('');setGoalForm({title:'',target:'',deadline:today()})}}>Cancelar</button>}</div></form><div className="goal-grid">{goals.length===0?<div className="panel"><Empty icon={Target} title="Nenhuma meta criada" text="Crie uma meta para começar a acompanhar seu progresso."/></div>:goals.map(g=><article className="panel goal-card" key={g.id}><div className="goal-top"><span className="goal-icon"><Target size={18}/></span><div className="goal-actions"><button className="icon-btn" onClick={()=>{setEditingGoal(g.id);setGoalForm({title:g.title,target:String(g.target),deadline:g.deadline||today()})}}><Pencil size={15}/></button><button className="icon-btn danger" onClick={()=>setGoals(goals.filter(x=>x.id!==g.id))}><Trash2 size={15}/></button></div></div><h3>{g.title}</h3><p>Prazo: {formatDate(g.deadline)}</p><div className="goal-progress"><i style={{width:`${Math.min(100,Math.round(g.progress/g.target*100))}%`}}/></div><div className="goal-bottom"><b>{g.progress} de {g.target}</b><span>{Math.min(100,Math.round(g.progress/g.target*100))}%</span></div><div className="goal-stepper"><button className="secondary-btn" disabled={g.progress<=0} onClick={()=>setGoals(goals.map(x=>x.id===g.id?{...x,progress:Math.max(0,x.progress-1)}:x))}>−</button><span>Atualizar progresso</span><button className="secondary-btn" disabled={g.progress>=g.target} onClick={()=>setGoals(goals.map(x=>x.id===g.id?{...x,progress:Math.min(x.target,x.progress+1)}:x))}>+</button></div></article>)}</div></section>}
        {page==='timer'&&<section><PageHeading title="Timer de foco" desc="Alterne sessões de concentração e pausa."/><div className="panel timer-settings"><label>Foco (minutos)<input type="number" min="1" max="180" value={focusMinutes} onChange={e=>{const v=Math.min(180,Math.max(1,Number(e.target.value)||1));setFocusMinutes(v);if(phase==='focus')resetTimer('focus',v)}}/></label><label>Pausa (minutos)<input type="number" min="1" max="60" value={breakMinutes} onChange={e=>{const v=Math.min(60,Math.max(1,Number(e.target.value)||1));setBreakMinutes(v);if(phase==='break')resetTimer('break',v)}}/></label></div><div className="timer-card"><div className="form-actions timer-tabs"><button className={phase==='focus'?'primary-btn':'secondary-btn'} onClick={()=>resetTimer('focus')}>Foco</button><button className={phase==='break'?'primary-btn':'secondary-btn'} onClick={()=>resetTimer('break')}>Pausa</button></div><div className="timer-ring"><span>{timeText}</span><small>{seconds===0?'SESSÃO CONCLUÍDA':running?'EM ANDAMENTO':phase==='focus'?'TEMPO DE FOCO':'TEMPO DE PAUSA'}</small></div><div className="timer-controls"><button className="primary-btn" onClick={toggleTimer}>{running?'Pausar':seconds===0?'Começar novamente':'Começar'}</button><button className="secondary-btn" onClick={()=>resetTimer()}>Reiniciar</button>{seconds===0&&<button className="secondary-btn" onClick={()=>resetTimer(phase==='focus'?'break':'focus')}>{phase==='focus'?'Fazer pausa':'Voltar ao foco'}</button>}</div><p className="muted">{focusSessions} sessões de foco concluídas.</p></div></section>}
        {page==='flashcards'&&<Flashcards cards={flashcards} setCards={setFlashcards} onAI={()=>openAI('flashcards')}/>}
        {page==='quiz'&&<Quizzes quizzes={quizzes} setQuizzes={setQuizzes} onAI={()=>openAI('quiz')}/>}
        {page==='notes'&&<Notes notes={notes} setNotes={setNotes} onAI={()=>openAI('summary')}/>}
        {page==='ai'&&<AIStudio config={config} initialKind={aiKind} onSettings={()=>setPage('settings')} onSave={saveAI}/>}
        {page==='settings'&&<section><PageHeading eyebrow="DO SEU JEITO" title="Configurações" desc="Gerencie seu perfil e personalize seu espaço."/><form className="panel editor-form profile-editor" onSubmit={updateProfile}><div className="profile-editor-heading"><span className="eyebrow">MEU PERFIL</span><h3>Suas informações</h3></div><div className="profile-photo-row"><div className="profile-photo">{profileForm.photo?<img src={profileForm.photo} alt="Foto de perfil"/>:(profileForm.name||user).slice(0,1).toUpperCase()}</div><label className="upload-label"><Camera size={16}/> Escolher foto da galeria<input type="file" accept="image/*" onChange={handleProfilePhoto}/></label>{profileForm.photo&&<button type="button" className="text-btn danger-text" onClick={()=>setProfileForm({...profileForm,photo:''})}>Remover foto</button>}</div><label>Nome<input value={profileForm.name} onChange={e=>setProfileForm({...profileForm,name:e.target.value})} required/></label><label>E-mail<input type="email" value={profileForm.email} onChange={e=>setProfileForm({...profileForm,email:e.target.value})}/></label><label>Sobre mim<textarea value={profileForm.bio} onChange={e=>setProfileForm({...profileForm,bio:e.target.value})} placeholder="Escreva algo sobre você..."/></label><button className="primary-btn"><Save size={16}/> Salvar perfil</button>{settingsMessage&&<p className="success-message">{settingsMessage}</p>}</form><div className="panel settings-panel"><h3>Aparência</h3><p className="muted">Escolha a paleta do StudySpace. A mudança será aplicada em todo o aplicativo.</p><div className="theme-options">{palettes.map(([id,label,color])=><button type="button" key={id} className={`theme-choice ${theme===id?'chosen':''}`} onClick={()=>setTheme(id)}><span style={{background:color}}/>{label}{theme===id&&<Check size={14}/>}</button>)}</div><p className="muted settings-note">As preferências ficam salvas neste navegador.</p></div><GeminiSettings config={config} setConfig={setConfig}/><div className="panel ai-panel"><span className="eyebrow">PRIVACIDADE</span><h3>Sobre seus dados</h3><p>Esta versão guarda informações no armazenamento local do navegador. O cadastro não é uma conta segura na nuvem e não sincroniza entre aparelhos. As novas senhas ficam protegidas por hash local, mas isso não equivale a autenticação de servidor. Dados do navegador podem ser acessados por quem controla o dispositivo. Não reutilize senhas de outros serviços.</p><div className="form-actions"><button className="secondary-btn" onClick={exportData}>Exportar dados (JSON)</button><label className="upload-label">Restaurar backup<input type="file" accept=".json,application/json" onChange={importData}/></label></div>{backupMessage&&<p role="status">{backupMessage}</p>}</div></section>}
      </div>
    </main>
  </div>
}

function formatDate(value){if(!value)return 'Sem data';const [y,m,d]=value.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString('pt-BR')}
function NavButton({item,active,onClick}){const Icon=item.icon;return <button aria-current={active?'page':undefined} className={`nav-button ${active?'active':''}`} onClick={onClick}><Icon size={18}/><span>{item.label}</span>{active&&<i/>}</button>}
function PageHeading({eyebrow,title,desc}){return <div className="page-heading"><h1>{title}</h1><p>{desc}</p></div>}
function Empty({icon:Icon,title,text}){return <div className="empty-state"><Icon size={26}/><b>{title}</b><span>{text}</span></div>}
function ColorPicker({value,onChange}){return <div className="color-field"><span>Cor</span><div className="color-options">{['sand','sage','lavender','rose','blue'].map(c=><button type="button" aria-label={c} title={c} aria-pressed={value===c} key={c} className={`color-swatch ${c} ${value===c?'selected':''}`} onClick={()=>onChange(c)}/>)}</div></div>}
function Dashboard({user,tasks,pending,completed,percent,goals,setPage,toggleTask,cards,quizzes,focusSessions}){
  return <section><div className="welcome-row"><div><span className="eyebrow">{todayLabel.toUpperCase()}</span><h1>Bom te ver, {user} <span className="wave">✳</span></h1><p>Veja suas tarefas, materiais e progresso.</p></div><button className="secondary-btn" onClick={()=>setPage('tasks')}><Plus size={16}/> Nova tarefa</button></div>
    <div className="hero-card"><div><span className="hero-kicker"><Clock3 size={14}/> SUA ROTINA</span><h2>Hora de <em>estudar.</em></h2><p>{focusSessions} sessões de foco concluídas.</p><button className="hero-btn" onClick={()=>setPage('timer')}>Começar sessão de foco <ChevronRight size={16}/></button></div><div className="hero-art"><div className="sun-disc"/><div className="book-shape"><div/><div/><div/></div><span className="art-star star-a">✳</span><span className="art-star star-b">✦</span></div></div>
    <div className="stats-grid"><Stat icon={CheckSquare} label="Tarefas concluídas" value={completed} detail={`${pending.length} pendentes`}/><Stat icon={TrendingUp} label="Seu progresso" value={`${percent}%`} detail="Das tarefas criadas"/><Stat icon={Target} label="Metas ativas" value={goals.length} detail={`${goals.filter(g=>g.progress>=g.target).length} concluídas`}/></div>
    <div className="dashboard-quick"><button className="panel quick-link" onClick={()=>setPage('flashcards')}><BookOpen size={21}/><span><b>{cards.length} flashcards</b><small>Revisar cartões</small></span><ChevronRight size={16}/></button><button className="panel quick-link" onClick={()=>setPage('quiz')}><GraduationCap size={21}/><span><b>{quizzes.length} quizzes</b><small>Praticar questões</small></span><ChevronRight size={16}/></button><button className="panel quick-link" onClick={()=>setPage('ai')}><Sparkles size={21}/><span><b>Estúdio IA</b><small>Criar materiais</small></span><ChevronRight size={16}/></button></div><div className="dashboard-columns"><div className="panel section-panel"><div className="panel-heading"><div><span className="eyebrow">NO SEU RADAR</span><h3>Próximas tarefas</h3></div><button className="text-btn" onClick={()=>setPage('tasks')}>Ver todas <ChevronRight size={15}/></button></div>{pending.length===0?<div className="empty-inline">Tudo em dia! Que tal adicionar uma tarefa?</div>:pending.slice(0,4).map(t=><div className="task-row compact" key={t.id}><button className="check" onClick={()=>toggleTask(t.id)}/><span className={`task-color-dot ${t.color||'sand'}`}/><span>{t.title}<small className="task-meta">{formatDate(t.date)} {t.time&&` · ${t.time}`}</small></span></div>)}</div><div className="panel focus-panel"><div className="focus-icon"><Clock3 size={20}/></div><span className="eyebrow">MOMENTO DE FOCO</span><h3>Seu próximo<br/>passo começa agora.</h3><p>Uma pausa nas distrações pode mudar seu dia.</p><button className="text-btn" onClick={()=>setPage('timer')}>Abrir timer <ChevronRight size={15}/></button></div></div>
  </section>
}
function Stat({icon:Icon,label,value,detail}){return <div className="stat-card"><div className="stat-top"><span>{label}</span><Icon size={17}/></div><strong>{value}</strong><small>{detail}</small></div>}
function Calendar({events,setEvents,eventForm,setEventForm,editingEvent,setEditingEvent,saveEvent,editEvent}){
  const [month,setMonth]=useState(new Date())
  const [selected,setSelected]=useState(today())
  const year=month.getFullYear(),m=month.getMonth(),first=new Date(year,m,1).getDay(),count=new Date(year,m+1,0).getDate()
  const cells=[...Array(first).fill(null),...Array.from({length:count},(_,i)=>i+1)]
  const dayEvents=events.filter(e=>e.date===selected)
  return <section><PageHeading eyebrow="VISUALIZE SEUS PLANOS" title="Calendário" desc="Crie eventos independentes das suas tarefas."/><div className="calendar-layout"><div className="panel calendar-panel"><div className="calendar-head"><button className="secondary-btn" onClick={()=>setMonth(new Date(year,m-1,1))}>←</button><h2>{month.toLocaleDateString('pt-BR',{month:'long',year:'numeric'})}</h2><button className="secondary-btn" onClick={()=>setMonth(new Date(year,m+1,1))}>→</button></div><div className="calendar-grid">{['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map(d=><b key={d}>{d}</b>)}{cells.map((day,i)=>{const date=day?`${year}-${String(m+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`:'';return <button type="button" key={i} disabled={!day} onClick={()=>{if(day){setSelected(date);setEventForm(f=>({...f,date}))}}} className={`calendar-day ${date===today()?'today':''} ${date===selected?'selected-day':''}`}>{day&&<><span>{day}</span>{events.filter(e=>e.date===date).slice(0,2).map(e=><small className={`event-chip ${e.color||'sage'}`} key={e.id}>{e.title}</small>)}</>}</button>})}</div><p className="calendar-hint">Selecione um dia para ver ou adicionar eventos. Tarefas não são exibidas aqui.</p></div>
    <div className="calendar-side"><form className="panel editor-form" onSubmit={saveEvent}><h3>{editingEvent?'Editar evento':'Novo evento'}</h3><label>Nome do evento<input value={eventForm.title} onChange={e=>setEventForm({...eventForm,title:e.target.value})} placeholder="Ex.: Prova de matemática" required/></label><label>Data<input type="date" value={eventForm.date} onChange={e=>{setEventForm({...eventForm,date:e.target.value});setSelected(e.target.value)}} required/></label><label>Horário<input type="time" value={eventForm.time} onChange={e=>setEventForm({...eventForm,time:e.target.value})}/></label><label>Descrição<textarea value={eventForm.description} onChange={e=>setEventForm({...eventForm,description:e.target.value})} placeholder="Detalhes (opcional)"/></label><ColorPicker value={eventForm.color} onChange={color=>setEventForm({...eventForm,color})}/><div className="form-actions"><button className="primary-btn"><Plus size={15}/>{editingEvent?'Salvar evento':'Adicionar evento'}</button>{editingEvent&&<button type="button" className="secondary-btn" onClick={()=>{setEditingEvent('');setEventForm({title:'',date:selected,time:'',color:'sage',description:''})}}>Cancelar</button>}</div></form><div className="panel selected-events"><span className="eyebrow">AGENDA DO DIA</span><h3>{formatDate(selected)}</h3>{dayEvents.length===0?<p className="muted">Nenhum evento neste dia.</p>:dayEvents.map(e=><div className="event-row" key={e.id}><span className={`task-color-dot ${e.color||'sage'}`}/><div><b>{e.title}</b><small>{e.time||'Sem horário'}{e.description&&` · ${e.description}`}</small></div><button className="icon-btn" onClick={()=>editEvent(e)}><Pencil size={14}/></button><button className="icon-btn danger" onClick={()=>setEvents(events.filter(x=>x.id!==e.id))}><Trash2 size={14}/></button></div>)}</div></div></div></section>
}
