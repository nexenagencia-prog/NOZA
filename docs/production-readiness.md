# NOZA — validação de produção

Base: deployment ef28f9391b978d9417096869149b7a3af08880b9 (preserva sete commits posteriores à main original).

- IA desativada por padrão: NOZA_ENABLE_AI=true somente após autorização de orçamento e verificação da chave/modelos. As chamadas à API têm custo potencial. Não executar chamadas reais para teste sem autorização.
- Supabase NOZA: indisponível na conexão administrativa atual. Não usar o projeto Rayus. Auditar tabelas, RLS, Storage e acesso antes de publicar.
- Resend: configurar RESEND_API_KEY e NOZA_MEETINGS_FROM (domínio verificado) no ambiente apropriado; testar envio sem dados reais.
- Gravação local: mistura áudio dos participantes presentes no início, vídeo apenas local. Não é gravação multipista/composição em nuvem. Solicitar consentimento antes de gravar; implementar persistência privada e remoção.
- Análise: não exibir notas, datas, participantes, progresso ou gravações inventadas. Exibir somente evidências associadas à gravação.
- Planos: sincronizar Start/Pro/Business com a LP, confirmação do preço de adicionais, assinatura e limites server-side antes de ativar checkout real.
- Não aprovar produção antes de testes de autenticação, isolamento entre salas, duas redes/dispositivos, gravação, importação, análise, pagamento sandbox e cancelamento.

## LiveKit pilot

- Set NOZA_ENABLE_LIVEKIT=true only on a verified free Build project, with LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET configured in Vercel. Never expose secrets client-side.
- Pilot limited to two participants per room; authenticated users only, owner or verified invited email. Instant rooms are persisted first. No unrestricted links. Chat uses reliable LiveKit data packets, not permanent history.
- SDK-based connection and reconnection replace direct peer-to-peer signaling. This is not a verified end-to-end deployment; database policies, token, audio/video and guest invitation must be tested.
- NOZA_ENABLE_CHECKOUT defaults off; prices in the base checkout follow the LP (Start 59.90, Pro 99.90, Business 199). Business addons displayed at 9.90; checkout for custom addons, usage enforcement and legacy subscriber reconciliation are not implemented. Keep checkout disabled until tested.
- No paid services enabled and no real payment or AI request made by this change.

## Fluxo de reunião e feedback
Cada participante pode consentir e ativar seu reconhecimento de voz no navegador. Trechos finais são compartilhados pelo LiveKit e identificados pelo emissor autenticado; não são diarização biométrica, podem ter eco/omissões e não capturam áudio de quem não ativou o recurso. O anfitrião autoriza e-mail antes de compartilhar link. Relatório local descritivo é gerado mesmo sem OpenAI; sem evidência semântica, nenhuma nota de Skill é inventada. A IA opcional utiliza falas do usuário e contexto de outros participantes, condicionada a NOZA_ENABLE_AI=true. Essa flag permanece desativada para evitar custos. Gravação permanece local, sem egress em nuvem. Testar com dois usuários, microfones e consentimento reais antes de declarar pronto.
