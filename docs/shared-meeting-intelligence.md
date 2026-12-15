# NOZA — inteligência compartilhada por reunião (fase 1)
 
Decisão: cadastro obrigatório e gratuito para convidados. A transcrição e indicadores observáveis devem ser compartilhados apenas com membros autorizados que consentiram. Insights estratégicos e relatório completo ficam privados ao assinante. A prévia gratuita deve usar a mesma transcrição sem novas chamadas de IA.

Esta fase contém funções determinísticas testáveis para contabilizar palavras, segmentos, marcas de interrogação e participação relativa por palavras transcritas, sem inferência de emoções ou atenção. Identifica anfitrião por creator_id e convidados de agenda pelo e-mail confirmado. Valida assinatura ativa com vencimento futuro de forma conservadora. Não concede acesso em função de dados editáveis pelo usuário. Não representa tempo de fala.

## Bloqueios antes de habilitar em produção
- Vincular salas espontâneas a um registro de reunião persistido com proprietário verificável; implementar convites autenticados por servidor, não confiar em presence ou link público.
- Criar persistência de segmentos por sala com identificador único, RLS e autorização de participantes; registrar consentimento e retirada, parar captura quando necessário. Não enviar áudio/transcrição pelos canais públicos existentes.
- Integrar provedor de transcrição compartilhada (áudio misturado ou segmentado por falante) após validar português, qualidade, latência e custo. Nenhuma chave de terceiros nesta fase.
- Garantir uma única análise final por reunião e versão da transcrição por trava atômica persistida no banco; limite por plano no servidor; não utilizar cache apenas em memória de funções serverless.
- Distribuir apenas dados compartilháveis e prévia individual; manter preparação, notificações estratégicas e relatório completo privados. Não usar relatórios demonstrativos como resultado real.
- Reconciliar status/planos da cobrança e banco, incluindo testes gratuitos quando autorizados e períodos de assinatura válidos. Não alterar preços ou pagamentos nesta fase.
- Executar testes de integração com duas contas, tentativa de acesso de terceiro, duplicação, revogação, reconexão, limite de horas e relatório final. A versão atual da sala não foi alterada.
 
Teste unitário: node --test lib/meeting/shared-intelligence.test.mjs
