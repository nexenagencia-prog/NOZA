'use client';

import {accountStorage,accountIndexedDB,accountName} from '../../lib/security/account-storage';
import {useEffect,useMemo,useState} from 'react';
import type {CSSProperties} from 'react';
import {useRouter} from 'next/navigation';
import {CalendarDays,ChevronLeft,ChevronRight,CircleHelp,Headphones,Maximize2,MessageCircle,Mic2,Play,Sparkles,Target,Users} from 'lucide-react';
import AppSidebar from '../AppSidebar';
import AppTopbar from '../AppTopbar';
import {analysisThemeClass,analysisThemeVars} from '../analysis-theme.mjs';
import './analysis.css';
import '../analysis-theme.css';

type Recording={id:string;title:string;phrase?:string;thumbnail?:string;performance?:number;src?:string;duration?:number;uploadedAt?:string;transcript?:string;analysis?:{mode?:string;observations?:{title:string;evidence:string;action:string}[];limitations?:string;summary?:string;skills?:{skill:string;score:number;confidence:number;evidence:string;action:string;reading?:string}[];next_action?:string}};
type Metric={label:string;value:number;copy:string;Icon:typeof MessageCircle;action?:string};

const SELECTED_KEY='zyvo-selected-analysis';
const RECORDINGS_KEY='zyvo-recordings';
function buildMetrics(recording:Recording|null):Metric[]{
 const skills=recording?.analysis?.skills;
 return Array.isArray(skills)?skills.filter(s=>typeof s.skill==='string'&&Number.isFinite(s.score)&&s.score>=0&&s.score<=100&&typeof s.evidence==='string'&&s.evidence.trim()&&s.confidence>=0.5).map(s=>({label:s.skill,value:Math.round(s.score),copy:s.evidence,action:s.action,Icon:MessageCircle})):[];
}
function readRecordings():Recording[]{
  try{
    const raw=accountStorage.getItem(RECORDINGS_KEY);
    if(!raw)return[];
    const parsed=JSON.parse(raw);
    return (Array.isArray(parsed)?parsed:Array.isArray(parsed?.recordings)?parsed.recordings:[]).filter(Boolean);
  }catch{return[]}
}
function readSelected():Recording|null{
  try{
    const params=new URLSearchParams(window.location.search);
    const id=params.get('analysis');
    const saved=accountStorage.getItem(SELECTED_KEY);
    if(saved){
      const parsed=JSON.parse(saved) as Recording;
      if(!id||parsed.id===id)return parsed;
    }
    return readRecordings().find(item=>item.id===id)??null;
  }catch{return null}
}

export default function AnalysisPageClient(){
  const router=useRouter();
  const [recording,setRecording]=useState<Recording|null>(null);
  const [recordings,setRecordings]=useState<Recording[]>([]);
  const [selectedMetric,setSelectedMetric]=useState<Metric|null>(null);

  useEffect(()=>{
    const list=readRecordings();
    setRecordings(list);
    setRecording(readSelected()??list[0]??null);
  },[]);

  const metrics=useMemo(()=>buildMetrics(recording),[recording]);
  const score=metrics.length?Math.round(metrics.reduce((sum,item)=>sum+item.value,0)/metrics.length):null;
  const sorted=[...metrics].sort((a,b)=>b.value-a.value);
  const strongest=sorted[0];
  const weakest=sorted.at(-1);
  const currentIndex=recording?recordings.findIndex(item=>item.id===recording.id):-1;
  const canNavigate=recordings.length>1&&currentIndex>=0;
  const selectIndex=(index:number)=>{
    if(!recordings.length)return;
    const next=recordings[(index+recordings.length)%recordings.length];
    setRecording(next);
    setSelectedMetric(null);
    try{accountStorage.setItem(SELECTED_KEY,JSON.stringify(next))}catch{}
    window.history.replaceState(null,'',`/analise-reunioes?analysis=${encodeURIComponent(next.id)}`);
  };

  const thumb=recording?.thumbnail||'/skills-card.png';
  const metricFeedback=selectedMetric?{
    title:selectedMetric.label,
    headline:'Evidência observada na reunião',
    evidence:selectedMetric.copy,
    action:selectedMetric.action||'Nenhuma ação registrada.'
  }:null;
  return <main className="app-shell analysis-page">
    <AppSidebar/>
    <section className="content analysis-content">
      <AppTopbar/>
      <section className={analysisThemeClass('analysis-stage')} style={analysisThemeVars as CSSProperties}>
        <div className="analysis-heading"><button onClick={()=>router.push('/gravacoes')} aria-label="Voltar para gravações"><ChevronLeft/></button><div><span>ANÁLISE DE REUNIÕES</span><h1>Desempenho que<br/>gera resultados.</h1><p>IA conversacional baseada em evidências,<br/>momentos e decisões da reunião.</p></div></div>

        <div className="analysis-video">
          {recording?.src?<video src={recording.src} poster={thumb} controls preload="metadata"/>:<div className="analysis-video-image" style={{backgroundImage:`url(${thumb})`}}/>}
          {!recording?.src&&<span className="analysis-video-play" aria-label="Gravação indisponível">Sem vídeo</span>}
          {recording?.duration!=null&&<time>{Math.floor(recording.duration/60)} min</time>}
          <button className="analysis-video-nav left" disabled={!canNavigate} onClick={()=>selectIndex(currentIndex-1)} aria-label="Vídeo anterior"><ChevronLeft/></button>
          <button className="analysis-video-nav right" disabled={!canNavigate} onClick={()=>selectIndex(currentIndex+1)} aria-label="Próximo vídeo"><ChevronRight/></button>
        </div>

        <article className="analysis-meeting analysis-panel"><div className="analysis-date"><CalendarDays/>{recording?.uploadedAt?new Date(recording.uploadedAt).toLocaleString('pt-BR'):'Data não registrada'}</div><h2>{recording?.title||'Nenhuma reunião selecionada'}</h2><p>{recording?.phrase||'Selecione uma gravação real.'}</p></article>

        <article className={"analysis-score analysis-panel"+(metricFeedback?" is-feedback":"")}>{metricFeedback?<div className="analysis-skill-feedback"><button onClick={()=>setSelectedMetric(null)} aria-label="Voltar ao score geral"><ChevronLeft/></button><span>HISTÓRICO DE SKILLS · ESTA REUNIÃO</span><h2>{metricFeedback.title}</h2><strong>{selectedMetric!.value}%</strong><h3>{metricFeedback.headline}</h3><p>{metricFeedback.evidence}</p><div><b>PRÓXIMO AJUSTE</b><p>{metricFeedback.action}</p></div><small>Este feedback fica vinculado a esta reunião no histórico.</small></div>:<div className="analysis-score-ring" style={{'--analysis-score':`${score??0}%`} as CSSProperties}><div><strong>{score??'—'}</strong>{score!==null&&<span>/100</span>}<b>Score geral</b><small>{score===null?'Evidência insuficiente':'Baseado nas skills analisadas'}</small></div></div>}</article>

        <div className="analysis-metrics">{metrics.map(({label,value,copy,Icon,action})=><article className={"analysis-metric analysis-panel"+(selectedMetric?.label===label?" selected":"")} key={label} role="button" tabIndex={0} onClick={()=>setSelectedMetric({label,value,copy,Icon,action})} onKeyDown={event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();setSelectedMetric({label,value,copy,Icon,action})}}}><div className="analysis-mini-ring" style={{'--score':`${value*3.6}deg`} as CSSProperties}><strong>{value}%</strong></div><Icon/><h3>{label}</h3><p>{copy}</p><div className="analysis-bar"><i style={{width:`${value}%`}}/></div></article>)}</div>

        <aside className="analysis-insights analysis-panel"><h3><Sparkles/> Principais insights</h3>{metrics.length&&strongest&&weakest?<><div><p><strong>{strongest.label} · {strongest.value}%</strong><span>{strongest.copy}</span></p></div><div><p><strong>{weakest.label} · {weakest.value}%</strong><span>{weakest.copy}</span></p></div><div><p><strong>Próximo passo</strong><span>{recording?.analysis?.next_action||'Sem ação registrada.'}</span></p></div></>:<p>{recording?.analysis?.summary||'Nenhuma análise baseada em evidências disponível. Os indicadores só aparecem após uma análise real.'}</p>}</aside>
        {recording?.analysis?.observations?.length? <article className="analysis-panel" style={{padding:20}}><h3>Feedback da conversa · observações</h3>{recording.analysis.observations.map((item,i)=><div key={i} style={{marginTop:14}}><strong>{item.title}</strong><p>{item.evidence}</p><p>{item.action}</p></div>)}<p>{recording.analysis.limitations}</p><p>{recording.analysis.next_action}</p></article>:null}
        {recording?.transcript&&<article className="analysis-panel" style={{padding:20}}><h3>Transcrição da reunião</h3><p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',maxHeight:360,overflow:'auto'}}>{recording.transcript}</p></article>}
      </section>
    </section>
  </main>;
}
