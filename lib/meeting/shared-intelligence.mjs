// Shared, observable meeting indicators. No AI calls, emotion inference or invented scores.
export function sharedIndicators(segments) {
 const by = new Map();
 const seen = new Set();
 for (const s of Array.isArray(segments) ? segments : []) {
  if (!s || typeof s.id !== 'string' || seen.has(s.id) || typeof s.speakerId !== 'string' || typeof s.text !== 'string') continue;
  const clean=s.text.trim(); if (!clean) continue; seen.add(s.id);
  const words=clean.split(/\s+/u).length;
  const row=by.get(s.speakerId)||{speakerId:s.speakerId,words:0,segments:0,questionMarks:0};
  row.words+=words;row.segments++;row.questionMarks+=(clean.match(/\?/g)||[]).length;
  by.set(s.speakerId,row);
 }
 const total=[...by.values()].reduce((sum,row)=>sum+row.words,0);
 return {totalWords:total,participants:[...by.values()].map(row=>({...row,wordShare:total?Math.round(row.words/total*100):0}))};
}
export function guestFeedback(segments,speakerId){
 const {totalWords,participants}=sharedIndicators(segments);
 const own=participants.find(row=>row.speakerId===speakerId);
 return {totalWords,own:own||null,notice:'Indicadores de palavras transcritas, não de atenção, emoção, qualidade ou tempo de fala. Podem estar incompletos.'};
}
export function isPaidHost(profile){
 return Boolean(profile && ['start','pro','performance','business'].includes(profile.plan) && profile.subscription_status==='active' &&
 typeof profile.current_period_end==='string' && Number.isFinite(Date.parse(profile.current_period_end)) && Date.parse(profile.current_period_end)>Date.now());
}
export function meetingRole(meeting,user){
 if(!meeting||!user||!user.id||user.is_anonymous===true)return null;
 if(meeting.creator_id===user.id)return 'host';
 const email=typeof user.email==='string'&&user.email_confirmed_at?user.email.trim().toLowerCase():'';
 const guests=Array.isArray(meeting.analysis?.agendaGuests)?meeting.analysis.agendaGuests:[];
 return email&&guests.some(g=>typeof g?.email==='string'&&g.email.trim().toLowerCase()===email)?'guest':null;
}
