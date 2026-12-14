import {NextRequest,NextResponse} from 'next/server';
import {AccessToken,RoomServiceClient} from 'livekit-server-sdk';
import {createClient} from '@supabase/supabase-js';
import {createServerSupabaseClient} from '../../../../lib/supabase/server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function POST(req:NextRequest){
 try{
  const s=await createServerSupabaseClient();
  const {data:{user}}=await s.auth.getUser();
  if(!user||user.is_anonymous)return NextResponse.json({error:'Entre na sua conta para participar.'},{status:401});
  const url=process.env.LIVEKIT_URL,key=process.env.LIVEKIT_API_KEY,secret=process.env.LIVEKIT_API_SECRET;
  const dbUrl=process.env.NEXT_PUBLIC_SUPABASE_URL,service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(process.env.NOZA_ENABLE_LIVEKIT!=='true'||!url||!key||!secret||!dbUrl||!service)return NextResponse.json({error:'A videoconferência está aguardando configuração do LiveKit.'},{status:503});
  const body=await req.json().catch(()=>({}));let id=typeof body.room==='string'?body.room:'';
  const admin=createClient(dbUrl,service,{auth:{persistSession:false,autoRefreshToken:false}});
  if(!id){
   id=crypto.randomUUID();
   const result=await s.from('meetings').insert({id,creator_id:user.id,subject:'Reunião NOZA',starts_at:new Date().toISOString(),analysis:{agendaGuests:[]}}).select('id').single();
   if(result.error||!result.data)return NextResponse.json({error:'Não foi possível criar a reunião.'},{status:503});
  }
  if(!uuid.test(id))return NextResponse.json({error:'Link de reunião inválido.'},{status:400});
  const {data:meeting,error}=await admin.from('meetings').select('id,creator_id,status,analysis').eq('id',id).maybeSingle();
  if(error||!meeting)return NextResponse.json({error:'Sala indisponível.'},{status:404});
  const email=user.email?.trim().toLowerCase();
  const invited=Boolean(user.email_confirmed_at&&email&&Array.isArray(meeting.analysis?.agendaGuests)&&meeting.analysis.agendaGuests.some((g:any)=>typeof g?.email==='string'&&g.email.trim().toLowerCase()===email));
  const host=meeting.creator_id===user.id;
  if(!host&&!invited)return NextResponse.json({error:'Você não está autorizado a participar desta sala.'},{status:403});
  if(['completed','cancelled','canceled'].includes(String(meeting.status))||['completed','cancelled','canceled'].includes(String(meeting.analysis?.agendaStatus)))return NextResponse.json({error:'Esta reunião foi encerrada.'},{status:410});
  const roomName='noza-'+id;
  const rooms=new RoomServiceClient(url.replace(/^wss:/,'https:').replace(/^ws:/,'http:'),key,secret);
  const existing=await rooms.listRooms([roomName]);
  if(!existing.length)await rooms.createRoom({name:roomName,maxParticipants:2,emptyTimeout:60,departureTimeout:30});
  const token=new AccessToken(key,secret,{identity:user.id,name:String(user.user_metadata?.full_name||user.user_metadata?.name||'Participante').slice(0,80),ttl:'90s'});
  token.addGrant({roomJoin:true,room:roomName,canPublish:true,canSubscribe:true,canPublishData:true});
  return NextResponse.json({url,token:await token.toJwt(),room:id,host},{headers:{'Cache-Control':'no-store'}});
 }catch(error){console.error('Space token failed',error instanceof Error?error.name:'unknown');return NextResponse.json({error:'Não foi possível conectar à sala.'},{status:503});}
}
