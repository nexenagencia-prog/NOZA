# NOZA — validação de produção

Base: deployment ef28f9391b978d9417096869149b7a3af08880b9 (preserva sete commits posteriores à main original).

- IA desativada por padrão: NOZA_ENABLE_AI=true somente após autorização de orçamento e verificação da chave/modelos. As chamadas à API têm custo potencial. Não executar chamadas reais para teste sem autorização.
- Supabase NOZA: indisponível na conexão administrativa atual. Não usar o projeto Rayus. Auditar tabelas, RLS, Storage e acesso antes de publicar.
- Resend: configurar RESEND_API_KEY e NOZA_MEETINGS_FROM (domínio verificado) no ambiente apropriado; testar envio sem dados reais.
- Gravação local: mistura áudio dos participantes presentes no início, vídeo apenas local. Não é gravação multipista/composição em nuvem. Solicitar consentimento antes de gravar; implementar persistência privada e remoção.
- Análise: não exibir notas, datas, participantes, progresso ou gravações inventadas. Exibir somente evidências associadas à gravação.
- Planos: sincronizar Start/Pro/Business com a LP, confirmação do preço de adicionais, assinatura e limites server-side antes de ativar checkout real.
- Não aprovar produção antes de testes de autenticação, isolamento entre salas, duas redes/dispositivos, gravação, importação, análise, pagamento sandbox e cancelamento.
