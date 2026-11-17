# Besouro Ares

## Configuração usada na Vercel

O frontend usa `/api/besouro`, que encaminha chamadas ao serviço privado Sites `sellerpro-besouro-ares`. Configure `BESOURO_SITES_TOKEN` como variável sensível somente no servidor da Vercel (Production e Preview); nunca inclua o valor no Git ou em variáveis públicas. O serviço privado valida também a sessão Seller Pro de quem consulta, e exige ADM para alterações. O estado compartilhado fica em R2, fora do Supabase. Prazo máximo de 15 minutos, desligamento e falha de conexão continuam removendo os efeitos. Reiniciar o Worker não elimina o estado R2, mas o prazo continua válido.

Código do serviço hospedado: `services/besouro-sites/worker/index.js`. O Node abaixo é uma alternativa de hospedagem e não é usado pela rota privada da Vercel.

Serviço Node.js separado, sem dependências npm. Não possui SQL, migrations, escrita no Supabase ou chave service_role. Consulta apenas Auth e, quando necessário, `support_profiles.cargo` com o token do próprio usuário e as regras RLS existentes. Nunca aceita cargo enviado pelo navegador ou `user_metadata`.

## Publicação

1. Hospede o repositório em um serviço Node.js com Node 24, HTTPS e **uma única instância persistente**. Comando: `node services/besouro-ares/server.mjs`. Não usar funções serverless ou múltiplas réplicas: o estado é compartilhado em memória de um único processo.
2. Configure as variáveis do `.env.example` no host. `APP_ORIGIN` deve ser a origem exata do Seller Pro (sem caminho nem barra final). A chave é pública/publishable, nunca service_role. O serviço precisa de saída HTTPS para o Supabase existente.
3. Defina `serviceUrl` em `assets/js/besouro-config.js` com a URL HTTPS do serviço, sem barra final, e publique o frontend.
4. Entre com cargo `adm`, `admin` ou `administrador` e abra Perfil > Gestão > Besouro Ares. Ative um efeito por 30 segundos e confira em dois navegadores autenticados no Ares. Confirme o botão Desligar todos. Usuários suporte, líder e gestor não podem administrar os efeitos.

O endpoint PUT valida a sessão e o cargo no servidor a cada alteração. GET /state fornece somente IDs de efeitos e prazo; não expõe dados pessoais. GET /admin exige ADM. A autorização segue a prioridade de `app_metadata.cargo/role/funcao`, depois `support_profiles.cargo`, como o app existente. A proteção do cargo na tabela depende das RLS existentes. Nenhuma regra é alterada por este recurso.

## Comportamento

- Desligado por padrão; URL vazia desabilita o cliente. Reiniciar o serviço desliga tudo.
- 20 opções combináveis; duração de 10 a 900 segundos na API e opções de 30s, 1min, 5min e 15min no painel.
- Usuários com a nova versão do Ares recebem o estado ao entrar e a cada 2,5 segundos enquanto o navegador executar a página. Abas suspensas podem demorar a consultar novamente.
- Falha de comunicação restaura a tela; prazo local também remove a simulação. O painel ADM fica no Perfil, fora da tela afetada.
- Efeitos usam uma cópia congelada em Shadow DOM. Toda interação operacional fica bloqueada enquanto ativos para impedir cliques enganosos. Os dados e formulários originais permanecem preservados. Operações já enviadas antes de ativar não são canceladas.
- Mouse invertido é somente um cursor visual; não controla o mouse do sistema. Nomes trocados e cards sumidos existem apenas na cópia. O efeito de tremor respeita `prefers-reduced-motion`.
- Combinar efeitos que usam a mesma propriedade CSS pode fazer um prevalecer (por exemplo, filtros e overlays).
- Testes: `node --test tests/besouro-ares.test.mjs`.

## Verificação manual antes de produção

Teste as 20 opções individualmente; ativação em dois usuários; expiração; desligamento; queda do serviço; atualização da página; navegação por teclado; restauração de formulário previamente aberto. Verifique no Network que os efeitos não geram escrita no Supabase. A validação automatizada usa identidade simulada; não substitui o teste com contas reais e o serviço hospedado.

