# ⚽ Plataforma de Gestão Esportiva

MVP de um SaaS de **Organização/Gestão Esportiva** — gerenciamento de equipes,
atletas, treinamentos, jogos, presenças e estatísticas. Pronto para deploy de
**demonstração na Vercel**.

> ⚠️ Esta versão é de **demo**: roda 100% no navegador, sem servidor de banco
> de dados. Os dados são gravados localmente via **IndexedDB** e **não há tela
> de login** — o app já abre direto no dashboard com um usuário administrador
> de demonstração e dados de exemplo pré-carregados.

## ✨ Funcionalidades (MVP)

- 📊 Dashboard (próximos jogos/treinos, contagens, resultados recentes)
- 👥 Atletas (CRUD, perfil, estatísticas individuais, busca e filtros)
- 📅 Treinos (calendário mensal, CRUD, controle de presença)
- ⚽ Jogos (CRUD, registro de resultado, estatísticas por partida)
- 📈 Estatísticas (desempenho da equipe, artilheiros, ranking, gráficos)
- 🔔 Notificações (lista, marcar como lida, excluir)
- 👤 Configurações (perfil, tema claro/escuro, equipe, permissões)
- 🎨 Interface responsiva · Modo claro/escuro · Busca global (⌘K)

## 🛠️ Stack

| Camada        | Tecnologia                          |
| ------------- | ----------------------------------- |
| Framework     | Next.js 16 (App Router) + TypeScript |
| Estilo        | Tailwind CSS 4 + shadcn/ui          |
| Gráficos      | Recharts                            |
| Ícones        | Lucide React                        |
| Animações     | Framer Motion                       |
| Estado        | Zustand                             |
| **Persistência** | **IndexedDB** (100% client-side) |
| Deploy        | **Vercel**                          |

## 🚀 Deploy na Vercel

1. Faça push do projeto para um repositório GitHub.
2. Acesse [vercel.com](https://vercel.com) → **Add New → Project** → importe o
   repositório.
3. Framework Preset: **Next.js** (detectado automaticamente).
   - Build command: `next build`
   - Output: `.next`
4. **Nenhuma variável de ambiente é necessária** — o MVP roda sem backend.
5. Clique em **Deploy**.

Os dados de demonstração são criados automaticamente no navegador do visitante
na primeira abertura (semeadura do IndexedDB). Cada visitante tem seu próprio
conjunto de dados local, que persiste entre recargas.

## 💻 Desenvolvimento local

```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # build de produção
npm run start        # serve o build
```

Não há passo de `seed` nem `db` — a base local é populada no primeiro acesso.

## 🔧 Arquitetura da demo

```
src/
├── app/
│   ├── layout.tsx          # shell raiz (fontes, tema, toaster)
│   └── page.tsx            # renderiza <AppShell />
├── components/
│   ├── app/                # shell, sidebar, header, busca global
│   └── views/              # dashboard, athletes, trainings, matches...
├── lib/
│   ├── api.ts              # roteia chamadas `api(url, init)` ao IndexedDB
│   └── indexeddb.ts        # camada de dados + seed (client-side)
├── store/                  # zustand (navegação SPA)
└── types/                  # tipos compartilhados
```

Fluxo de dados: as views chamam `api<T>('/api/...')` que, em vez de `fetch`,
despacha para operações em `indexeddb.ts`. Assim a mesma interface continua
funcionando, mas sem nenhum servidor.

## 🧹 Resetar os dados de demonstração

Os dados ficam no IndexedDB do navegador. Para recriá-los, limpe o
armazenamento do site (DevTools → Application → IndexedDB → `sportsflow` →
excluir) e recarregue a página. Em código, `resetLocalDB()` (em
`@/lib/indexeddb`) apaga tudo e refaz o seed no próximo acesso.
