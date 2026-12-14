import {NextRequest,NextResponse} from 'next/server';
import {RoomServiceClient} from 'livekit-server-sdk';
import {createServerSupabaseClient} from '../../../../lib/supabase/server';
export async function POST(req:NextRequest){
 try{
  const s=await createServerSupabaseClient();const {data:{user}}=await s.auth.getUser();if(!user||user.is_anonymous)return NextResponse.json({error:'UNAUTHORIZED'},{status:401});
  const b=await req.json().catch(()=>({}));const id=typeof b.room==='string'?b.room:'';
  if(!/^[0-9a-f-]{36}$/i.test(id))return NextResponse.json({error:'INVALID_ROOM'},{status:400});
  const {data:m,error}=await s.from('meetings').select('id,analysis,status').eq('id',id).eq('creator_id',user.id).maybeSingle();
  if(error||!m)return NextResponse.json({error:'ROOM_NOT_FOUND'},{status:404});
  if(m.status==='completed')return NextResponse.json({ok:true,alreadyCompleted:true});
  const transcript=typeof b.transcript==='string'?b.transcript.slice(0,100000):'';
  const summary=typeof b.feedback?.summary==='string'?b.feedback.summary.slice(0,4000):'';
  const observations=Array.isArray(b.feedback?.observations)?b.feedback.observations.slice(0,10).map((x:any)=>({title:String(x?.title||'').slice(0,100),evidence:String(x?.evidence||'').slice(0,1000),action:String(x?.action||'').slice(0,1000)})):[];
  const skills=Array.isArray(b.feedback?.skills)?b.feedback.skills.slice(0,12).filter((x:any)=>typeof x?.skill==='string'&&typeof x?.evidence==='string'&&Number.isFinite(x.score)&&Number.isFinite(x.confidence)).map((x:any)=>({skill:x.skill.slice(0,80),score:Math.max(0,Math.min(100,x.score)),confidence:Math.max(0,Math.min(1,x.confidence)),evidence:x.evidence.slice(0,1000),action:String(x.action||'').slice(0,1000)})):[];
  const {error:save}=await s.from('meetings').update({status:'completed',transcript,analysis:{...(m.analysis||{}),summary,observations,skills,next_action:String(b.feedback?.next_action||'').slice(0,1000),mode:String(b.feedback?.mode||'observational'),completedAt:new Date().toISOString()},updated_at:new Date().toISOString()}).eq('id',id).eq('creator_id',user.id);
  if(save)return NextResponse.json({error:'SAVE_FAILED'},{status:503});
  const url=process.env.LIVEKIT_URL,key=process.env.LIVEKIT_API_KEY,secret=process.env.LIVEKIT_API_SECRET;
  let roomClosed=false;if(url&&key&&secret){try{const rooms=new RoomServiceClient(url.replace(/^wss:/,'https:').replace(/^ws:/,'http:'),key,secret);await rooms.deleteRoom('noza-'+id);roomClosed=true}catch{}}
  return NextResponse.json({ok:true,roomClosed});
 }catch{return NextResponse.json({error:'COMPLETE_FAILED'},{status:500})}
}
