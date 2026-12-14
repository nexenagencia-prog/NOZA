import {NextResponse,type NextRequest} from 'next/server';
import {createServerClient} from '@supabase/ssr';
import {safeReturnPath} from './lib/security/navigation.mjs';
const noStore=(r:NextResponse)=>{r.headers.set('Cache-Control','private, no-store, max-age=0');r.headers.set('Referrer-Policy','no-referrer');return r};
export async function middleware(request:NextRequest){
 const path=request.nextUrl.pathname;let response=NextResponse.next({request});
 if(path.startsWith('/api/')){
  if(!['GET','HEAD','OPTIONS'].includes(request.method)&&path!=='/api/billing/webhook'){
   const origin=request.headers.get('origin'),site=request.headers.get('sec-fetch-site');
   if(site==='cross-site'||(origin&&origin!==request.nextUrl.origin))return noStore(NextResponse.json({error:'FORBIDDEN_ORIGIN'},{status:403}));
  }
  return noStore(response);
 }
 if(path==='/auth/callback')return noStore(response);
 const publicPath=path==='/login';
 const login=()=>{const next=request.nextUrl.clone();next.pathname='/login';next.search='';next.searchParams.set('next',safeReturnPath(path+request.nextUrl.search));const result=NextResponse.redirect(next);for(const c of response.cookies.getAll())result.cookies.set(c);return noStore(result)};
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(!url||!key)return publicPath?noStore(response):noStore(new NextResponse('Autenticação temporariamente indisponível.',{status:503}));
 if(!request.cookies.getAll().some(c=>c.name.includes('-auth-token')))return publicPath?noStore(response):login();
 const s=createServerClient(url,key,{cookies:{getAll:()=>request.cookies.getAll(),setAll(cs){cs.forEach(({name,value})=>request.cookies.set(name,value));response=NextResponse.next({request});cs.forEach(({name,value,options})=>response.cookies.set(name,value,options))}}});
 try{
  const auth=await s.auth.getUser();
  if(auth.error||!auth.data.user||auth.data.user.is_anonymous)return publicPath?noStore(response):login();
  if(publicPath&&request.nextUrl.searchParams.get('reset')!=='1'){const r=NextResponse.redirect(new URL(safeReturnPath(request.nextUrl.searchParams.get('next')),request.url));for(const c of response.cookies.getAll())r.cookies.set(c);return noStore(r)}
  return noStore(response);
 }catch{return publicPath?noStore(response):noStore(new NextResponse('Não foi possível validar sua sessão. Tente novamente.',{status:503}))}
}
export const config={matcher:['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)']};
