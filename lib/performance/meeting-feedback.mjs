export function buildMeetingFeedback(segments,personalId){
 const clean=(Array.isArray(segments)?segments:[]).filter(s=>s&&typeof s.text==='string'&&s.text.trim()).slice(-4000);
 const own=clean.filter(s=>s.speakerId===personalId);
 const countWords=s=>s.trim().split(/\s+/).filter(Boolean).length;
 const words=own.reduce((a,s)=>a+countWords(s.text),0);
 const questionPattern=/\?|^(?:como|qual|quais|quanto|quando|onde|por que|o que|quem)\b/i;
 const questions=own.filter(s=>questionPattern.test(s.text.trim()));
 const others=clean.filter(s=>s.speakerId!==personalId);
 const counts={segments:clean.length,personalSegments:own.length,personalWords:words,possibleQuestions:questions.length,speakers:new Set(clean.map(s=>s.speakerId)).size};
 const observations=[];
 if(own.length)observations.push({title:'Participação registrada',evidence:own[0].text.slice(0,240),action:'Revise esta fala no contexto da conversa e verifique se ela ajudou a atingir seu objetivo.'});
 if(questions.length)observations.push({title:'Possível pergunta investigativa',evidence:questions[0].text.slice(0,240),action:'Verifique se a pergunta obteve uma resposta concreta e se você aproveitou essa informação.'});
 if(others.length)observations.push({title:'Escuta e continuidade',evidence:others[0].text.slice(0,240),action:'Compare esta fala com sua resposta posterior e confirme se você abordou a necessidade expressa.'});
 return {mode:'observational',summary:own.length?'Foram registradas '+own.length+' falas da sua sessão, com aproximadamente '+words+' palavras. A análise é descritiva, não uma avaliação de habilidade.':'Não há falas suficientes atribuídas à sua sessão para avaliar sua performance.',skills:[],observations,counts,next_action:questions.length?'Revise as perguntas registradas e transforme respostas em um próximo passo verificável.':'Na próxima conversa, explicite o objetivo e faça perguntas abertas antes de concluir.',limitations:'Transcrição por reconhecimento de voz do navegador, sujeita a omissões e atribuição incorreta por eco. Contagens e possíveis perguntas não são notas de habilidade.'};
}
