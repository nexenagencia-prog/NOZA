import {NextRequest,NextResponse} from 'next/server';
import {createServerSupabaseClient} from '../../../../lib/supabase/server';
export async function POST(req:NextRequest){
 try{
  const s=await createServerSupabaseClient();const {data:{user}}=await s.auth.getUser();if(!user)return NextResponse.json({error:'UNAUTHORIZED'},{status:401});
  const b=await req.json().catch(()=>({}));const id=typeof b.room==='string'?b.room:'';const email=typeof b.email==='string'?b.email.trim().toLowerCase():'';
  if(!/^[0-9a-f-]{36}$/i.test(id)||email.length>254||!/^\S+@\S+\.\S+$/.test(email))return NextResponse.json({error:'Informe um e-mail válido.'},{status:400});
  const {data:m,error}=await s.from('meetings').select('id,analysis,status').eq('id',id).eq('creator_id',user.id).maybeSingle();if(error||!m)return NextResponse.json({error:'Sala não encontrada.'},{status:404});
  if(['completed','cancelled','canceled'].includes(m.status))return NextResponse.json({error:'Sala encerrada.'},{status:410});
  const meta=m.analysis&&typeof m.analysis==='object'?m.analysis:{};const guests=Array.isArray(meta.agendaGuests)?meta.agendaGuests:[];
  if(!guests.some((g:any)=>g.email===email)&&guests.length>=20)return NextResponse.json({error:'Limite de convidados atingido.'},{status:409});
  const next=guests.some((g:any)=>g.email===email)?guests:[...guests,{email}];
  const result=await s.from('meetings').update({analysis:{...meta,agendaGuests:next}}).eq('id',id).eq('creator_id',user.id).select('id').single();
  if(result.error||!result.data)return NextResponse.json({error:'Não foi possível autorizar o convidado.'},{status:503});
  return NextResponse.json({ok:true});
 }catch{return NextResponse.json({error:'Falha ao autorizar convidado.'},{status:500})}
}
