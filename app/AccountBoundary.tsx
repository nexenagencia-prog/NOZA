'use client';
import {useEffect,useState} from 'react';
import {usePathname} from 'next/navigation';
import {createClient} from '../lib/supabase/client';
import {setAccountScope} from '../lib/security/account-storage';
export default function AccountBoundary({children,tools}:{children:React.ReactNode;tools:React.ReactNode}){
 const path=usePathname();const publicPage=path==='/login';const [identity,setIdentity]=useState<{id:string;name:string}|null>(null);const [failed,setFailed]=useState(false);
 useEffect(()=>{
  if(publicPage){setAccountScope(null);setIdentity(null);return}
  let alive=true;let verifiedId:string|null=null;const s=createClient();
  const deny=()=>{if(!alive)return;setAccountScope(null);setIdentity(null);setFailed(true)};
  const verify=async()=>{try{const {data:{user},error}=await s.auth.getUser();if(!alive)return;if(error||!user||user.is_anonymous){deny();return}if(verifiedId&&verifiedId!==user.id){deny();window.location.reload();return}verifiedId=user.id;const name=String(user.user_metadata?.full_name||user.user_metadata?.name||user.email?.split('@')[0]||'Usuário');setAccountScope(user.id,name);setIdentity({id:user.id,name});setFailed(false)}catch{deny()}};
  void verify();
  const {data:{subscription}}=s.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'||(verifiedId&&session?.user.id!==verifiedId)){deny();window.location.replace('/login');return}if(event==='SIGNED_IN'||event==='TOKEN_REFRESHED'||event==='USER_UPDATED')window.setTimeout(()=>void verify(),0)});
  const resume=()=>{if(document.visibilityState==='visible')void verify()};
  const onPageShow=(event:PageTransitionEvent)=>{if(event.persisted){setAccountScope(null);setIdentity(null);window.location.reload()}};
  document.addEventListener('visibilitychange',resume);window.addEventListener('pageshow',onPageShow);
  return()=>{alive=false;subscription.unsubscribe();document.removeEventListener('visibilitychange',resume);window.removeEventListener('pageshow',onPageShow);setAccountScope(null)};
 },[publicPage]);
 if(publicPage)return <>{children}</>;
 if(!identity)return <main style={{minHeight:'100vh',display:'grid',placeItems:'center',padding:24}}><div role="status">{failed?<><p>Não foi possível validar sua sessão. Nenhum dado privado foi aberto.</p><a href="/login">Entrar novamente</a> · <button onClick={()=>window.location.reload()}>Tentar novamente</button></>:'Verificando sua sessão…'}</div></main>;
 return <div key={identity.id} style={{display:'contents'}}>{children}{tools}</div>;
}
