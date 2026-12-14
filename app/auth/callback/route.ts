import {NextResponse,type NextRequest} from 'next/server';
import {createServerClient} from '@supabase/ssr';
import {safeReturnPath} from '../../../lib/security/navigation.mjs';
export async function GET(request:NextRequest){
 const url=new URL(request.url),code=url.searchParams.get('code');
 const failed=()=>{const r=NextResponse.redirect(new URL('/login?error=auth',url.origin));r.headers.set('Cache-Control','no-store');return r};
 const host=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(!code||!host||!key)return failed();
 const response=NextResponse.redirect(new URL(safeReturnPath(url.searchParams.get('next')),url.origin));
 const s=createServerClient(host,key,{cookies:{getAll:()=>request.cookies.getAll(),setAll:cs=>cs.forEach(({name,value,options})=>response.cookies.set(name,value,options))}});
 try{const {error}=await s.auth.exchangeCodeForSession(code);if(error)return failed();response.headers.set('Cache-Control','no-store');response.headers.set('Referrer-Policy','no-referrer');return response}catch{return failed()}
}
