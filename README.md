# ⚽ Plataforma de Gestão Esportiva

Sistema web para gerenciamento de equipes esportivas, atletas, treinamentos, jogos e estatísticas. **MVP** pronto para deploy no **Netlify** com **Supabase**.

## ✨ Funcionalidades (MVP)

- 🔐 Autenticação (login, cadastro, logout, recuperação de senha)
- 📊 Dashboard (próximos jogos/treinos, contagens, resultados recentes)
- 👥 Atletas (CRUD, perfil, estatísticas individuais, busca e filtros)
- 📅 Treinos (calendário mensal, CRUD, controle de presença)
- ⚽ Jogos (CRUD, registro de resultado, estatísticas por partida)
- 📈 Estatísticas (desempenho da equipe, artilheiros, ranking, gráficos)
- 🔔 Notificações (lista, marcar como lida, excluir)
- 👤 Configurações (perfil, tema claro/escuro, preferências)
- 🎨 Interface responsiva com identidade esportiva (verde campo)
- 🌗 Modo claro/escuro
- 🔒 Row Level Security (RLS) no Supabase

## 🛠️ Stack

| Camada        | Tecnologia                          |
| ------------- | ----------------------------------- |
| Framework     | Next.js 16 (App Router) + TypeScript |
| Estilo        | Tailwind CSS 4 + shadcn/ui          |
| Gráficos      | Recharts                            |
| Ícones        | Lucide React                        |
| Animações     | Framer Motion                       |
| Backend/BaaS  | **Supabase** (Auth + PostgreSQL + Storage) |
| Deploy        | **Netlify**                         |

> **Modo demo:** quando o Supabase não está configurado, a aplicação usa um banco local (Prisma/SQLite) com autenticação própria, para você testar toda a interface imediatamente.

## 🚀 Deploy no Netlify + Supabase

### 1. Criar projeto no Supabase

1. Acesse [supabase.com](https://supabase.com) e crie um novo projeto.
2. Vá em **Project Settings → API** e copie:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `publishable` key (formato `sb_publishable_***`) → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (apenas servidor)
3. Abra o **SQL Editor** e execute os scripts na ordem:
   - `supabase/migrations/0001_init_schema.sql`
   - `supabase/migrations/0002_auth_trigger.sql`
   - `supabase/migrations/0003_rls_policies.sql`
   - `supabase/migrations/0004_storage_buckets.sql`
4. (Opcional) Execute `supabase/seed.sql` para popular dados de exemplo.
5. Em **Authentication → Providers**, habilite **Email**.

### 2. Deploy no Netlify

1. Faça push do projeto para um repositório GitHub.
2. Acesse [app.netlify.com](https://app.netlify.com) → **Add new site → Import an existing project**.
3. Selecione o repositório. Configurações detectadas automaticamente via `netlify.toml`:
   - Build command: `bun run build`
   - Publish directory: `.next`
4. Em **Site settings → Environment variables**, adicione:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
5. Clique em **Deploy**.

> O plugin `@netlify/plugin-nextjs` é aplicado automaticamente e cuida do SSR, API routes e assets.

### 3. Uso

- Cadastre usuários pela tela de login (o `profile` é criado automaticamente via trigger).
- Crie uma equipe (admin/técnico), adicione atletas, agende treinos e jogos.
- Registre presenças e resultados para gerar estatísticas.

## 🧪 Contas de demonstração (modo local)

Após rodar `bun run seed`:

| Perfil       | E-mail              | Senha   |
| ------------ | ------------------- | ------- |
| Administrador | `admin@clube.com`  | `123456` |
| Técnico       | `tecnico@clube.com`| `123456` |
| Atleta        | `atleta1@clube.com`| `123456` |

## 💻 Desenvolvimento local

```bash
bun install
cp .env.example .env.local
bun run db:push      # cria o banco SQLite local
bun run seed         # popula dados de exemplo
bun run dev          # http://localhost:3000
```

## 🗄️ Estrutura

```
sport-management/
├── supabase/
│   ├── migrations/
│   │   ├── 0001_init_schema.sql      # tabelas + índices + triggers
│   │   ├── 0002_auth_trigger.sql     # auto-criação de profile
│   │   ├── 0003_rls_policies.sql     # RLS completo
│   │   └── 0004_storage_buckets.sql  # buckets + policies
│   └── seed.sql
├── prisma/schema.prisma              # espelho do modelo (modo demo)
├── scripts/seed.ts                   # seed do banco local
├── src/
│   ├── app/api/                      # API routes (auth, athletes, ...)
│   ├── components/
│   │   ├── app/                      # shell, sidebar, header, auth
│   │   ├── shared/                   # ui-bits, badges
│   │   ├── views/                    # dashboard, athletes, trainings...
│   │   └── ui/                       # shadcn/ui
│   ├── lib/                          # auth, supabase, db, utils
│   ├── store/                        # zustand
│   └── types/
├── .env.example
├── netlify.toml
└── next.config.ts
```

## 🔐 Segurança — RLS

As policies garantem que um usuário **nunca** acessa dados de uma equipe à qual não pertence, apenas alterando um ID. Resumo:

- **Admin/Coach**: criam e editam atletas, treinos, jogos, presenças e estatísticas das suas equipes.
- **Atleta**: visualiza apenas os dados da sua equipe e suas próprias estatísticas.
- **Notificações**: cada usuário vê apenas as suas.

## 📋 Roadmap (pós-MVP)

- Notificações em tempo real (Supabase Realtime)
- Chat da equipe
- Ranking dinâmico
- Relatórios em PDF
- Integração com calendário
- Aplicativo mobile
