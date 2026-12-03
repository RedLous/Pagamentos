# Pincelada Janota Lda — Pagamentos

App estática mobile-first para GitHub Pages, com autenticação, dados e notificações no Supabase.

## Publicar no GitHub Pages

1. Coloca estes ficheiros na raiz de um repositório GitHub.
2. Em **Settings → Pages**, escolhe **GitHub Actions** como origem da publicação.
3. Envia as alterações para `main` ou `master`. O workflow em `.github/workflows/deploy-pages.yml` publica o site.

## Configurar o Supabase

1. Executa `supabase/schema.sql` no **SQL Editor**. Se o schema já estiver instalado, executa pela ordem `supabase/migrations/20261201120000_username_login.sql` e `supabase/migrations/20261201130000_event_details_and_edit.sql`; estas migrações preservam os perfis e eventos existentes.
2. O URL do projeto e a chave pública `publishable` já estão configurados em `index.html`. Essa chave é pública e pode ficar no frontend; nunca coloques uma chave `service_role` no site.
3. Em **Authentication → URL Configuration**, configura `https://redlous.github.io/Pagamentos/` como **Site URL** e adiciona aos **Redirect URLs** tanto esse endereço como `https://redlous.github.io/Pagamentos/?email-confirmed=1`. O segundo é o destino do link de confirmação. Se usares outro URL, ajusta ambos.
4. Publica a Edge Function de login por nome. Instala a [Supabase CLI](https://supabase.com/docs/guides/cli), abre PowerShell nesta pasta e executa:

   ```powershell
   supabase login
   supabase link --project-ref yyhnelpuokqlwstaktky
   supabase secrets set APP_ORIGIN=https://redlous.github.io
   supabase functions deploy username-login
   ```

   `APP_ORIGIN` é apenas a origem (sem caminho `/REPOSITORIO/`). Se usares outro utilizador do GitHub ou domínio próprio, substitui-a pela origem real. A função usa `SUPABASE_SERVICE_ROLE_KEY` apenas no ambiente seguro do Supabase; nunca a coloques no HTML nem no GitHub.
5. Abre o site, escolhe **Criar conta** e cria a tua conta administradora com o teu email, uma palavra-passe forte e um nome de utilizador como `admin`. Confirma o email, se solicitado.
6. No **SQL Editor**, promove apenas a tua conta:

   ```sql
   update public.profiles
   set role = 'admin'
   where email = 'teu-email@exemplo.pt';
   ```

7. Volta ao site e inicia sessão com o teu email ou nome de utilizador e a palavra-passe escolhida. O painel de administrador abre automaticamente. As novas contas recebem sempre a função de animador, até serem promovidas manualmente.

O painel de administrador começa por apresentar todos os eventos por pagar, do mais antigo para o mais recente. O calendário é opcional: quando se escolhe um mês, a lista e os totais do painel ficam limitados a esse mês; **Limpar** remove apenas o mês selecionado e mantém os restantes filtros. Ao abrir o perfil de um animador, o total pendente inclui todos os seus eventos por pagar, independentemente do mês selecionado. A pesquisa aceita nome ou utilizador do perfil, nome do evento e data. O administrador pode alternar cada evento entre pago e por pagar; ao marcar como pago, o animador recebe uma notificação.

No menu da conta, o administrador pode editar o próprio perfil e os perfis dos animadores. O botão de tema no canto superior direito alterna entre modo claro e escuro e guarda a preferência neste navegador.

O URL de recuperação de palavra-passe é calculado a partir do endereço atual, pelo que funciona também em repositórios GitHub Pages alojados num subcaminho. A recuperação exige o email da conta.

Ao abrir `index.html` diretamente como ficheiro (`file://`), os links de confirmação e recuperação regressam ao URL publicado `https://redlous.github.io/Pagamentos/`, pois um ficheiro local não tem uma origem web válida para o Supabase.
