// Browser cache isolation. Never import legacy data without verified ownership.
let scope:string|null=null;
let displayName='Usuário';
export function setAccountScope(id:string|null,name?:string){scope=id;displayName=name?.trim().slice(0,80)||'Usuário'}
export function accountName(){return displayName}
const key=(name:string)=>scope?'noza-account:'+scope+':'+name:null;
export const accountStorage={
 getItem(name:string){const k=key(name);if(!k||typeof window==='undefined')return null;return window.localStorage.getItem(k)},
 setItem(name:string,value:string){const k=key(name);if(!k||typeof window==='undefined')throw Error('Sessão não verificada');window.localStorage.setItem(k,value)},
 removeItem(name:string){const k=key(name);if(k&&typeof window!=='undefined')window.localStorage.removeItem(k)}
};
export const accountIndexedDB={open(name:string,version?:number){const k=key(name);if(!k||typeof window==='undefined')throw Error('Sessão não verificada');return window.indexedDB.open(k,version)}};
