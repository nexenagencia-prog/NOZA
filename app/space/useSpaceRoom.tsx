'use client';
import {useEffect,useRef,useState,useCallback} from 'react';
import {Room,RoomEvent,Track,type Participant} from 'livekit-client';

export type RoomParticipant={id:string;userId:string;name:string;image:string;activity:string;active:boolean;muted:boolean;cameraOn:boolean;stream?:MediaStream;local:boolean};
export type TranscriptSegment={id:string;speakerId:string;speaker:string;text:string;at:number;local:boolean};
export type RoomMessage={id:string;author:string;body:string;time:string;mine:boolean};
function initialsImage(name:string){return 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#25282b"/><text x="128" y="145" text-anchor="middle" fill="#fff" font-family="Arial" font-size="64">'+name.split(/\s+/).map(word=>word[0]).slice(0,2).join('').replace(/[^\p{L}\p{N}]/gu,'')+'</text></svg>')}
export function useSpaceRoom(stream:MediaStream|null,cameraOn:boolean,micOn:boolean){
 const [participants,setParticipants]=useState<RoomParticipant[]>([]);
 const [error,setError]=useState('');
 const [messages,setMessages]=useState<RoomMessage[]>([]);
 const [connected,setConnected]=useState(false);
 const [segments,setSegments]=useState<TranscriptSegment[]>([]);
 const transcriptRef=useRef<TranscriptSegment[]>([]);
 const appendSegment=useCallback((segment:TranscriptSegment)=>{if(transcriptRef.current.some(x=>x.id===segment.id))return;transcriptRef.current=[...transcriptRef.current,segment].slice(-4000);setSegments(transcriptRef.current)},[]);
 const [host,setHost]=useState(false);
 const roomRef=useRef<Room|null>(null);
 const latest=useRef({stream,cameraOn,micOn});latest.current={stream,cameraOn,micOn};
 const syncRef=useRef(()=>{});
 const queue=useRef<Promise<void>>(Promise.resolve());
 const published=useRef(new Map<string,MediaStreamTrack>());
 useEffect(()=>{
  let disposed=false;const room=new Room({adaptiveStream:true,dynacast:true});roomRef.current=room;
  function person(p:Participant,local:boolean):RoomParticipant{
   const tracks=Array.from(p.trackPublications.values()).filter(pub=>pub.track&&!pub.isMuted).map(pub=>pub.track!.mediaStreamTrack);
   const media=local?latest.current.stream||undefined:tracks.length?new MediaStream(tracks):undefined;
   const name=p.name||'Participante';
   return {id:p.identity,userId:p.identity,name,image:initialsImage(name),activity:p.isSpeaking?'Falando':'',active:true,muted:local?!latest.current.micOn:!tracks.some(t=>t.kind==='audio'),cameraOn:local?latest.current.cameraOn:tracks.some(t=>t.kind==='video'),stream:media,local};
  }
  const sync=()=>{if(disposed)return;setParticipants([person(room.localParticipant,true),...Array.from(room.remoteParticipants.values()).map(p=>person(p,false))])};syncRef.current=sync;
  room.on(RoomEvent.ParticipantConnected,sync).on(RoomEvent.ParticipantDisconnected,sync).on(RoomEvent.TrackSubscribed,sync).on(RoomEvent.TrackUnsubscribed,sync).on(RoomEvent.TrackMuted,sync).on(RoomEvent.TrackUnmuted,sync).on(RoomEvent.LocalTrackPublished,sync).on(RoomEvent.LocalTrackUnpublished,sync).on(RoomEvent.ActiveSpeakersChanged,sync);
  room.on(RoomEvent.Reconnecting,()=>{if(!disposed){setConnected(false);setError('Reconectando à reunião…')}});
  room.on(RoomEvent.Reconnected,()=>{if(!disposed){setConnected(true);setError('');sync()}});
  room.on(RoomEvent.Disconnected,()=>{if(!disposed){setConnected(false);setParticipants([]);setError('Conexão encerrada. Reabra a sala para entrar novamente.')}});
  room.on(RoomEvent.DataReceived,(payload,participant,_kind,topic)=>{if(disposed||!participant)return;try{const data=JSON.parse(new TextDecoder().decode(payload));if(topic==='noza-transcript'){if(typeof data.id!=='string'||typeof data.text!=='string'||!data.text.trim()||data.text.length>2000)return;appendSegment({id:participant.identity+':'+data.id,speakerId:participant.identity,speaker:participant.name||'Participante',text:data.text.trim(),at:Date.now(),local:false});return;}if(topic!=='noza-chat')return;if(typeof data.body!=='string'||!data.body.trim()||data.body.length>2000)return;setMessages(items=>[...items,{id:crypto.randomUUID(),author:participant.name||'Participante',body:data.body,time:new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}),mine:false}].slice(-200))}catch{}});
  void (async()=>{
   try{
    const current=new URL(location.href);const response=await fetch('/api/space/token',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({room:current.searchParams.get('room')||''})});const data=await response.json();if(disposed)return;
    if(!response.ok)throw Error(data.error||'Sala indisponível.');
    current.searchParams.set('room',data.room);history.replaceState(history.state,'',current);
    await room.connect(data.url,data.token);if(disposed){await room.disconnect();return;}
    setHost(Boolean(data.host));setConnected(true);setError('');sync();
   }catch(e){if(!disposed)setError(e instanceof Error?e.message:'Não foi possível entrar na reunião.')}
  })();
  return()=>{disposed=true;roomRef.current=null;published.current.clear();void room.disconnect(false)};
 },[]);
 useEffect(()=>{
  if(!connected)return;
  const room=roomRef.current;if(!room)return;
  queue.current=queue.current.catch(()=>{}).then(async()=>{
   if(roomRef.current!==room)return;
   for(const kind of ['audio','video']){
    const current=published.current.get(kind);
    const desired=(kind==='audio'?latest.current.micOn:latest.current.cameraOn)?latest.current.stream?.getTracks().find(t=>t.kind===kind&&t.readyState==='live'):undefined;
    if(current===desired)continue;
    if(current){await room.localParticipant.unpublishTrack(current,false);published.current.delete(kind)}
    if(desired){await room.localParticipant.publishTrack(desired,{source:kind==='audio'?Track.Source.Microphone:Track.Source.Camera});published.current.set(kind,desired)}
   }
   syncRef.current();
  }).catch(()=>setError('Não foi possível publicar câmera ou microfone.'));
 },[stream,cameraOn,micOn,connected]);
 const sendMessage=useCallback(async(body:string)=>{const room=roomRef.current;const clean=body.trim().slice(0,2000);if(!room||!connected||!clean)return false;try{await room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify({body:clean})),{reliable:true,topic:'noza-chat'});setMessages(items=>[...items,{id:crypto.randomUUID(),author:'Você',body:clean,time:new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}),mine:true}].slice(-200));return true}catch{setError('Não foi possível enviar a mensagem.');return false}},[connected]);
 const publishTranscript=useCallback(async(text:string)=>{const clean=text.trim().slice(0,2000);const room=roomRef.current;if(!room||!connected||!clean)return false;const id=crypto.randomUUID();appendSegment({id:room.localParticipant.identity+':'+id,speakerId:room.localParticipant.identity,speaker:room.localParticipant.name||'Você',text:clean,at:Date.now(),local:true});try{await room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify({id,text:clean})),{reliable:true,topic:'noza-transcript'});return true}catch{setError('A fala foi registrada localmente, mas não foi compartilhada com a sala.');return false}},[connected,appendSegment]);
 const getTranscript=useCallback(()=>transcriptRef.current.slice(),[]);
 return {participants,error,messages,sendMessage,connected,host,segments,publishTranscript,getTranscript};
}
export function ParticipantMedia({person}:{person:RoomParticipant}){
 const ref=useRef<HTMLVideoElement>(null);
 const [ready,setReady]=useState(false);
 useEffect(()=>{setReady(false);if(ref.current){ref.current.srcObject=person.stream||null;void ref.current.play().catch(()=>{})}},[person.stream,person.cameraOn]);
 const showVideo=person.cameraOn&&Boolean(person.stream)&&ready;
 return <><img src={person.image||initialsImage(person.name)} alt="" style={showVideo?{display:'none'}:undefined}/>{person.cameraOn&&person.stream?<video ref={ref} autoPlay playsInline muted onLoadedData={()=>setReady(true)} onError={()=>setReady(false)} style={{display:showVideo?'block':'none'}}/>:null}</>;
}
export function ParticipantAudio({person,muted}:{person:RoomParticipant;muted:boolean}){
 const ref=useRef<HTMLAudioElement>(null);
 useEffect(()=>{const audio=ref.current;if(!audio)return;audio.srcObject=person.stream||null;const play=()=>{void audio.play().catch(()=>{})};play();window.addEventListener('pointerdown',play);return()=>window.removeEventListener('pointerdown',play)},[person.stream]);
 return person.local?null:<audio ref={ref} autoPlay muted={muted||person.muted}/>;
}
