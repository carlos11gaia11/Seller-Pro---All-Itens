# Seller Pro — Escritório 3D Online / Firebase Realtime Database

## Implementado no HUB
O escritório 3D tem Recepção, Controle Geral, Suportes, Reuniões, ARES,
ADS, Academy, Loja Pronta e Armazém. Os monitores e painéis abrem módulos
reais do HUB. A cena é renderizada no navegador; a comunicação social
usa SOMENTE Firebase Realtime Database, não tabelas Supabase.

Projeto Firebase: gamesellerpro
Banco: https://gamesellerpro-default-rtdb.firebaseio.com
Caminho isolado: sellerProOffice/v1

- presence / uid / sessionId: avatar, nome, posição, sala, skin, reação, timestamp.
- messages / pushId: mensagens curtas; cliente carrega apenas 35 recentes.
- A presença tem limpeza automática na desconexão com onDisconnect.remove.
- Posição é enviada com limitação de frequência e heartbeat de 25 segundos.
- Dados operacionais de sellers e chamados não são enviados ao Firebase.

## Para ativar o multiplayer

IMPORTANTE: commitar arquivos no GitHub não ativa Realtime Database Rules.

1. No Firebase Console (https://console.firebase.google.com/), selecione gamesellerpro.
2. Build → Authentication → Sign-in method → habilite Anonymous. Essa é a
   autenticação do MVP social, não a validação de funcionário.
3. Build → Realtime Database: confirme gamesellerpro-default-rtdb e a URL acima.
4. Abra a aba Rules do Realtime Database; revise e publique o conteúdo
   do arquivo firebase-office.rules.json na raiz do repositório.
5. Entre no HUB em dois navegadores ou computadores, abra Explorar 3D,
   confirme a visualização dos avatares e o chat em tempo real.
6. Feche uma sessão e confirme que a presença desaparece.
7. Acompanhe o uso, quotas, segurança e alertas de custo no Firebase Console.

## Segurança — importante
O Firebase Anonymous Auth permite vincular escritas a um Firebase UID mas
NÃO comprova que o visitante faz parte da Seller Pro. Os nomes exibidos
também não são verificados pelo backend Firebase. Um usuário externo que
consiga se autenticar anonimamente pode usar o espaço permitido pelas regras.

Não use o chat para dados pessoais, documentação fiscal, detalhes de chamados,
contas de sellers, senhas ou informações confidenciais.

Para uso restrito e corporativo, é necessário adicionar um emissor seguro de
Firebase Auth custom tokens, validando a identidade da sessão Seller Pro
no lado servidor e exigindo claims autorizados nas regras RTDB.
Nunca exponha service-account Firebase Admin ou chaves privadas no navegador.
Não é seguro transformar as regras RTDB em leitura/gravação pública.

Se a autenticação anônima ou as regras estiverem ausentes, o 3D continua
em modo individual e informa que o Firebase ainda não está conectado.

## Arquivos
- assets/js/hub-world-3d.js — câmera, WASD, exploração, raycast de painéis
- assets/js/hub-rooms-3d.js — salas, corredores e monitores clicáveis
- assets/js/hub-office-decor.js — mesas, recepção, plantas e esteira
- assets/js/hub-office-social.js — avatares, equipe online, mapa e chat
- assets/js/hub-office-firebase.js — Firebase SDK, Auth e Realtime Database
- assets/css/hub-office-v7.css — interface responsiva
- firebase-office.rules.json — regras de segurança para aplicar no Console

O ARES real e o armazenamento dos chamados no Supabase não foram alterados.
O Gustavo já tem cargo de administrador. O link do formulário de indicações
foi corrigido para https://crm-sellerpro.vercel.app/indicacoes.
