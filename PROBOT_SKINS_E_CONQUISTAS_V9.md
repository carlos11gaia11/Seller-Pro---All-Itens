# Probot HUB 9 — 20 skins especiais e conquistas

**Coleção:** 8 visuais gratuitos do modelo clássico + **20 modelos premium com silhuetas 3D diferentes**, animações e efeitos por tema.

## Conquistas e skins

| # | Skin | Raridade | Modelo 3D único | Como desbloquear |
|---|---|---|---|---|
| 1 | **Probot Infernal** | Épica | Demônio mecânico — Chifres curvos, mandíbula agressiva e brasas pelo corpo. | Pegue 3 cafés no escritório |
| 2 | **Probot Samurai** | Épica | Armadura japonesa — Kabuto, ombreiras em placas e katana nas costas. | Vença 1 batalha contra o Probot |
| 3 | **Probot Berserker** | Épica | Tanque brutal — Punhos enormes, ombreiras com espinhos e núcleo instável. | Vença 5 batalhas |
| 4 | **Probot Cyber Ninja** | Épica | Ninja cibernético — Máscara angular, duas lâminas cruzadas e turbinas nas botas. | Acesse 10 módulos diferentes |
| 5 | **Probot Dragão** | Lendária | Dragão metálico — Asas articuladas, cauda segmentada e focinho de dragão. | Acerte 20 caixas no caminhão |
| 6 | **Probot Rei Dourado** | Lendária | Soberano dourado — Coroa com pontas, manto longo e cetro real. | Conclua seu checklist em 3 dias diferentes |
| 7 | **Probot Fantasma** | Épica | Entidade espectral — Corpo suspenso e transparente, véu etéreo e olhos vazados. | Explore o escritório durante 30 minutos |
| 8 | **Probot Tóxico** | Épica | Biohazard químico — Máscara respiratória, tubos externos e tanques de fluido neon. | Pegue 15 cafés no escritório |
| 9 | **Probot Gladiador** | Épica | Guerreiro de arena — Elmo crestado, escudo redondo maciço e lança. | Acerte 20 perguntas do Quiz Amazon |
| 10 | **Probot Caçador** | Épica | Caçador tecnológico — Visor monocular, ombreira tática e rifle scanner cenográfico. | Visite 6 salas diferentes do escritório |
| 11 | **Probot Holográfico** | Lendária | Entidade digital — Membros fragmentados em pixels, anéis de dados e face holográfica. | Envie 10 mensagens ao Probot |
| 12 | **Probot Apocalipse** | Épica | Pós-apocalíptico — Chassis assimétrico de sucata, motor exposto e antena rachada. | Conclua 50 tarefas do checklist |
| 13 | **Probot Cavaleiro Sombrio** | Lendária | Cavaleiro das sombras — Elmo negro com chifres, armadura gótica e espada longa. | Vença 10 batalhas |
| 14 | **Probot Vulcânico** | Lendária | Colosso de magma — Armadura de rocha, fissuras laranja e ombros vulcânicos. | Acerte 40 caixas no caminhão |
| 15 | **Probot Tempestade** | Lendária | Deus do trovão — Bobinas de Tesla, antenas gêmeas e eletricidade crepitante. | Acerte 50 perguntas do Quiz Amazon |
| 16 | **Probot Fera** | Épica | Predador mecânico — Cabeça lupina, mandíbula com presas e garras nos quatro membros. | Dance 10 vezes no escritório |
| 17 | **Probot Anúbis** | Lendária | Guardião egípcio — Cabeça de chacal, orelhas altas e colar de ouro com hieróglifos. | Acesse o HUB em 7 dias diferentes |
| 18 | **Probot Pirata Mecânico** | Épica | Pirata steampunk — Chapéu tricórnio, gancho, tapa-olho e engrenagens de bronze. | Sente-se em 20 ocasiões no escritório |
| 19 | **Probot Imperador Galáctico** | Lendária | Soberano cósmico — Halo orbital, armadura estelar e dois ombros flutuantes. | Explore as 9 áreas principais do escritório |
| 20 | **Probot Lendário Seller Pro** | Mítica | Campeão máximo do HUB — Exoesqueleto laranja exclusivo, asas de energia e coroa mecânica. | Desbloqueie as outras 19 skins especiais |

## O que muda realmente no 3D

Os oito visuais gratuitos usam a estrutura original do Probot, com variação de cores e detalhes pequenos. Os 20 especiais têm geometrias próprias construídas dinamicamente em Three.js, incluindo variações na cabeça, torso, ombros, asas, pernas, acessórios e efeitos de animação. Podem ser inspecionados no **showroom 3D** mesmo antes de desbloquear, com rotação e animações de caminhada e dança.

## Progressão individual

Cada conquista tem uma métrica, uma meta numérica, um contador visível e uma skin específica. Completar a missão habilita **somente aquela skin**. A última skin, **Probot Lendário Seller Pro**, exige que as outras 19 especiais estejam desbloqueadas. É possível equipar/desquipar skins já liberadas tanto na galeria quanto no escritório 3D.

Eventos válidos: clique real em módulos do HUB, checklists marcados, questionários respondidos corretamente, caixas acertadas, vitórias no jogo de batalha, entradas em salas do escritório, minutos ativos de exploração, usos do café, danças, mesas de suporte, conversas com Probot e dias distintos de acesso.

## Liberação ADM e preço

As concessões manuais feitas por administradores continuam verificadas pela tabela Supabase `hub_probot_skin_grants`, com regras de acesso (RLS) preexistentes. Os 12 identificadores de skins premium anteriores foram preservados para manter as concessões existentes, embora parte dos nomes/visuais tenha mudado.

**R$ 4,99** continua sendo uma etiqueta visual de referência das especiais: não existe checkout nem cobrança implementada. Skins podem ser obtidas por conquistas ou por concessão ADM.

## Limitação atual importante

Os contadores e prêmios por conquistas desta versão são **armazenados localmente por usuário neste navegador** (localStorage). Não são prova de atividade validada por servidor, nem sincronizam automaticamente entre dispositivos. Isso é adequado para gamificação interna experimental, **não para cobrança ou benefícios monetizáveis**. As concessões do ADM permanecem separadas no backend. Para conquistas persistentes entre computadores e resistentes a manipulação, seria necessário registrar e validar os eventos em backend confiável; para eventos próprios do escritório 3D, a arquitetura de dados deve continuar usando Firebase, não as tabelas operacionais do Supabase.

## Arquivos técnicos

- `data/probot-skins-achievements-v9.json`: estrutura JSON com IDs, cores, modelos, efeitos, raridade e regras de cada skin.
- `assets/js/hub-skin-catalog-v9.js`: versão consumível diretamente no navegador.
- `assets/js/hub-achievements-v9.js`: contabilização das missões e liberação individual.
- `assets/js/hub-premium-geometry-v9.js`: 20 variações de geometria em Three.js.
- `assets/js/hub-office-probot-rig.js`: aplicação dinâmica do visual a cada avatar.
- `assets/js/hub-skin-showroom-v9.js`: prévia 3D giratória de skins bloqueadas e liberadas.
- `assets/css/hub-skins-v9.css`: apresentação dos modelos e quadro de conquistas.
