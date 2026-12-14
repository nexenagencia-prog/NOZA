import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

const PRICES={monthly:{start:59.9,pro:99.9,business:199},annual:{start:47.92,pro:79.92,business:199}} as const;
export async function POST(req:NextRequest){
 if(process.env.NOZA_ENABLE_CHECKOUT!=='true')return NextResponse.json({error:'Contratação indisponível durante a validação.'},{status:503});
 const token=process.env.MERCADOPAGO_ACCESS_TOKEN;
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(!token||!url||!key)return NextResponse.json({error:'Configuração de pagamento indisponível.'},{status:503});
 const jar=await cookies();
 const supabase=createServerClient(url,key,{cookies:{getAll:()=>jar.getAll(),setAll(){}}});
 const {data:{user}}=await supabase.auth.getUser();
 if(!user?.email)return NextResponse.json({error:'Faça login para assinar.'},{status:401});
 const body=await req.json().catch(()=>({}));
 const plan=body.plan as keyof typeof PRICES.monthly;
 const requestedBilling=body.billing;
 const billing=requestedBilling==='annual'||requestedBilling==='monthly'?requestedBilling:null;
 if(!billing||!['start','pro','business'].includes(plan))return NextResponse.json({error:'Plano inválido.'},{status:400});
 const price=PRICES[billing][plan];
 if(!price)return NextResponse.json({error:'Plano inválido.'},{status:400});
 const origin=new URL(req.url).origin;
 const external_reference=user.id+'|'+plan+(billing?'|'+billing:'');
 const payload:any={
   reason:('NOZA '+plan.toUpperCase())+(billing==='annual'?' ANUAL':''),
   external_reference,
   payer_email:user.email,
   back_url:origin+'/planos?billing=return',
   auto_recurring:{frequency:billing==='annual'?12:1,frequency_type:'months',transaction_amount:Math.round(price*(billing==='annual'?12:1)*100)/100,currency_id:'BRL',free_trial:{frequency:7,frequency_type:'days'}}
 };
 const mp=await fetch('https://api.mercadopago.com/preapproval',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(payload),cache:'no-store'});
 const data=await mp.json();
 if(!mp.ok)return NextResponse.json({error:'Não foi possível iniciar a assinatura.',detail:data?.message},{status:502});
 const now=new Date();
 await supabase.from('profiles').update({plan,subscription_status:'pending',mercadopago_preapproval_id:data.id,trial_started_at:now.toISOString(),trial_ends_at:new Date(now.getTime()+7*86400000).toISOString()}).eq('id',user.id);
 return NextResponse.json({url:data.init_point});
}