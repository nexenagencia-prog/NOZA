# NOZA — validação de isolamento
Acesso administrativo ao banco NOZA indisponível no conector (apenas Rayus). Nenhuma migração executada. Não declarar segurança integral antes de testar RLS.
- Middleware falha fechado; callback aceita somente retorno interno; browser exige getUser; cache por conta. Chaves legadas não são importadas sem prova de titularidade. Isolamento de aplicação, não criptografia do disco.
- Links de reunião exigem proprietário ou e-mail confirmado convidado; token curto. Validar reentrada com token ainda válido após encerramento.
- Retirado lookup privilegiado de avatar por e-mail arbitrário.
- Testar contas A/B, rotas privadas sem login, ID alheio, link encaminhado a terceiro, convite confirmado, encerramento, troca de conta, logout/voltar, gravações, notas, relatórios e RLS via REST.
- Auditar RLS em meetings(creator_id), notes(user_id), profiles(id), performance_events(user_id), skill_profiles(user_id), development_goals(user_id), demais tabelas, buckets, funções e views. Revogar anon e restringir authenticated por auth.uid() com USING e WITH CHECK após confirmar schema. Proteger colunas de cobrança. Revisar MFA, rate limits, credenciais e dependências. Não aplicar SQL genérico em banco não verificado.
