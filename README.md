# Pincelada Janota — Pagamentos

App estática mobile-first para GitHub Pages, com autenticação, dados e notificações no Supabase.

## Publicar no GitHub Pages

1. Coloca estes ficheiros na raiz de um repositório GitHub.
2. Em **Settings → Pages**, escolhe **GitHub Actions** como origem da publicação.
3. Envia as alterações para `main` ou `master`. O workflow em `.github/workflows/deploy-pages.yml` publica o site.

## Configurar o Supabase

1. Cria um projeto Supabase e executa `supabase/schema.sql` no **SQL Editor**.
2. No início do módulo JavaScript de `index.html`, substitui `YOUR_PROJECT_ID` e `YOUR_SUPABASE_ANON_KEY` pelos dados do projeto. Usa apenas a chave pública `anon`/publishable; nunca coloques uma chave `service_role` no site.
3. Em **Authentication → URL Configuration**, configura o URL do GitHub Pages como **Site URL** e adiciona o mesmo endereço aos **Redirect URLs**. Para um repositório de projeto será semelhante a `https://UTILIZADOR.github.io/REPOSITORIO/`.
4. Abre o site, escolhe **Criar conta** e cria a tua conta com o email que será administrador. Se a confirmação de email estiver ativa, confirma primeiro o email.
5. No **SQL Editor**, promove apenas essa conta:

   ```sql
   update public.profiles
   set role = 'admin'
   where email = 'teu-email@exemplo.pt';
   ```

6. Volta ao site e inicia sessão com a mesma conta. O painel de administrador abre automaticamente. Os animadores usam o mesmo formulário de login; as novas contas recebem sempre a função de animador.

O URL de recuperação de palavra-passe é calculado a partir do endereço atual, pelo que funciona também em repositórios GitHub Pages alojados num subcaminho.
