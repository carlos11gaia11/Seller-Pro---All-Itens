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

## HUB 8 — chat de voz, Probot e escritório interativo

A versão 8 substitui o avatar humano pela figura Probot 3D. As skins já autorizadas
pela conta podem ser equipadas diretamente dentro do escritório, com prévia,
cadeado para premium e acessórios visuais em algumas skins. O avatar anima
caminhada, dança, aceno, cadeira no computador e café.

Na sala dos Suportes é possível clicar em cadeiras para **sentar** e usar o
computador; no balcão há uma máquina de café e uma área de dança interativas.
Essas interações aparecem também para colegas pelo campo de presença `seat`,
`skinId` e `emote`, escritos exclusivamente no Firebase.

### Ativar a voz entre suportes (opcional)

1. No projeto Firebase `gamesellerpro`, habilite **Firebase Authentication
   (Anonymous)** e publique a versão **atualizada** de
   `firebase-office.rules.json` — agora também contém os nós `voiceMembers`
   e `voiceSignals`.
2. Abra o HUB via **HTTPS**, entre em Explorar 3D, e confirme que a presença
   Firebase indica o estado online.
3. Cada participante deve clicar explicitamente em **Entrar na voz** e
   autorizar o microfone; nenhum microfone é ativado automaticamente.
4. Use **Silenciar** para não transmitir ou **Sair** para encerrar e liberar
   o microfone. Se o navegador bloquear reprodução automática de outro usuário,
   clique em **Ouvir colegas**.
5. Teste com dois dispositivos/contas diferentes. A sala usa WebRTC
   ponto a ponto, sinalizada pelo Firebase RTDB. O limite experimental é
   cinco participantes, definido no cliente (não é quota garantida pelo servidor).
6. STUN público pode não conectar pessoas em redes corporativas fechadas.
   Para confiabilidade real, implemente um servidor TURN com credenciais
   temporárias, emitidas por backend seguro. Sem TURN, a voz é experimental.

**Privacidade:** o Firebase grava apenas presença e sinais temporários de
negociação WebRTC (offer/answer/ICE); não armazena áudio, transcrições ou
gravações. A sessão do microfone encerra ao fechar o escritório. O servidor
Firebase não garante identidade de colaborador enquanto o login é anônimo.
Não compartilhe informações confidenciais no espaço experimental.

A publicação de código no GitHub/Vercel não ativa Authentication, não configura
TURN e não publica automaticamente regras RTDB no projeto Firebase.
