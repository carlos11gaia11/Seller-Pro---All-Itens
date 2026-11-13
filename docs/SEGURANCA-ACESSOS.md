# Segurança de acessos — Seller Pro

## Cadastro exclusivamente pelo painel de gestão

As páginas públicas de cadastro e o script de autoinscrição foram desativados.
O botão "Criar conta" foi retirado do login.

Os novos usuários devem ser criados no painel de gestão por uma conta autorizada,
utilizando a Edge Function `leader-admin`, ação `save_access` (ou `save_support`).
A função valida o token de sessão e a função/cargo no Supabase antes de utilizar
`auth.admin.createUser`; a chave administrativa permanece em segredo no ambiente
de execução da Edge Function.

**Bloqueio de verdade (obrigatório):** no painel Supabase do projeto, acessar
**Authentication > Providers > Email** (ou as configurações de Signups da versão
atual) e desabilitar **Allow new users to sign up**. A simples remoção de um
formulário HTML **não impede** chamadas diretas a `supabase.auth.signUp()`.
Após desabilitar novos cadastros, confirmar que a Edge Function administrativa
continua podendo criar usuários com `auth.admin.createUser`.
Não desabilite login, recuperação de senha ou usuários existentes.

## Chaves, .env e rotação

- `sb_publishable_...`: chave **pública**, normal no frontend. NÃO é um segredo.
  Requer RLS rigoroso em todas as tabelas, buckets e funções expostos.
- `SUPABASE_SERVICE_ROLE_KEY` ou `sb_secret_...`: chaves **privilegiadas**;
  nunca colocar em HTML, JS para navegador, repositórios ou arquivos publicados.
  Nas Edge Functions, usar `Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')`.
- O `.env` local é ignorado pelo Git. O arquivo `.env.example` traz somente
  placeholders. Em produção, guardar segredos nos controles de **Edge Function
  Secrets**, secrets do CI/CD ou backend seguro.
- **Atenção:** frameworks que geram sites estáticos incorporam valores
  `VITE_*` / `NEXT_PUBLIC_*` no pacote entregue ao navegador. Eles NÃO ficam
  secretos só porque vieram de um `.env`.

Se alguma chave privilegiada tiver sido exposta, revogue/rotacione a credencial
no painel do Supabase, atualize todas as Edge Functions e integrações servidoras,
reinicie/republique os serviços necessários e valide os acessos. Depois, revise
o histórico do Git e logs, pois remover uma chave do arquivo atual não apaga
revisões anteriores. Não compartilhe as novas chaves em tickets ou chats.

A configuração atual do frontend utiliza a chave **publishable** do Supabase,
não uma `service_role`. Uma chave publishable não precisa ser tratada como
segredo e sua substituição não equivale à revogação de chaves comprometidas.

## Privacidade do repositório

Alterar em **GitHub > repositório > Settings > General > Danger Zone >
Change repository visibility > Make private**, confirmar a operação e revisar
colaboradores, GitHub Pages e integrações/deploy. Tornar privado NÃO revoga
credenciais que já foram expostas quando o repositório era público.

## Checklist

1. Confirmar que o formulário público e as rotas de autoinscrição não existem.
2. Desabilitar signups no Supabase Authentication e testar chamada de cadastro direto.
3. Criar uma conta de teste pelo painel de gestão; validar que recebe o papel esperado.
4. Validar bloqueio de acesso de um usuário comum à Edge Function administrativa.
5. Auditar políticas RLS para acesso indevido aos dados e confirmar o Storage.
6. Tornar o repositório privado e revisar o histórico em busca de segredos reais.
7. Rotacionar somente credenciais comprometidas e validar todas as integrações.
