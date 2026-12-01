![NexStock logo](frontend/sources/titlepng.png)

# NexStock

Sistema de gestão de estoque para uma loja de roupas, desenvolvido como projeto fictício em grupo para o TCC do Forja.

## Integrantes

- Bryan David
- Vinicius Lima
- Henrique

## Tecnologias

- **Frontend:** Next.js 16, React, TypeScript e Tailwind CSS.
- **Backend:** Node.js, Express e TypeScript.
- **Banco de dados:** PostgreSQL.

## Requisitos

- Node.js 20.9 ou superior e npm.
- PostgreSQL acessível pela máquina onde o backend será executado.
- Um banco com o esquema-base do projeto, incluindo as tabelas `usuarios` e `produtos`.

> As migrações incluídas neste repositório complementam o esquema existente: criam categorias, adicionam o estoque mínimo e criam o histórico de movimentações. Elas não criam as tabelas-base `usuarios` e `produtos`.

## Configuração

Na raiz do repositório, instale as dependências:

```bash
npm run setup
```

Crie o arquivo de configuração do backend a partir do exemplo:

```powershell
Copy-Item BackEnd\.env.example BackEnd\.env
```

Edite `BackEnd/.env` com os dados do PostgreSQL:

```dotenv
PORT=3001
DATABASE_URL=postgres://<usuario>:<senha>@localhost:5432/nexstock
SESSION_SECRET=<chave-aleatoria-com-pelo-menos-32-caracteres>
```

O nome de usuário, a senha, o host e o nome do banco devem corresponder à sua instalação. Não compartilhe nem versione o arquivo `.env`.

Opcionalmente, configure `frontend/.env.local` se a API não estiver em `http://localhost:3001`:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:3001
```

Reinicie o frontend depois de alterar essa variável.

## Preparar o banco e criar um usuário

1. Inicie o PostgreSQL e confirme que o banco indicado por `DATABASE_URL` está acessível.
2. Garanta que o esquema-base, incluindo `usuarios` e `produtos`, já foi criado ou restaurado.
3. Na raiz do projeto, aplique as migrações:

   ```bash
   npm run migrate --prefix BackEnd
   ```

4. Crie um usuário para entrar no sistema:

   ```bash
   npm run seed --prefix BackEnd
   ```

   O comando solicita nome, e-mail e senha com pelo menos 12 caracteres. Usuários são armazenados no banco; a senha é salva como hash.

## Executar em desenvolvimento

Inicie frontend e backend juntos, na raiz:

```bash
npm run dev
```

Ou inicie cada serviço em um terminal separado:

```bash
npm run dev:backend
```

```bash
npm run dev:frontend
```

Abra [http://localhost:3000](http://localhost:3000), entre com o usuário criado pelo seed e acesse a visão geral do estoque. O frontend usa a API em `http://localhost:3001` por padrão. O backend reinicia quando os arquivos TypeScript mudam.

## Scripts

Na raiz:

| Comando | Descrição |
| --- | --- |
| `npm run setup` | Instala dependências do backend e do frontend. |
| `npm run dev` | Inicia backend e frontend em paralelo. |
| `npm run dev:backend` | Inicia somente a API. |
| `npm run dev:frontend` | Inicia somente o frontend. |

No diretório `frontend`:

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento. |
| `npm run build` | Gera a versão de produção. |
| `npm run start` | Inicia a versão de produção após o build. |
| `npm run lint` | Executa o ESLint. |

No diretório `BackEnd`:

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia a API em modo de desenvolvimento. |
| `npm run migrate` | Aplica as migrações de categorias, estoque mínimo e movimentações. |
| `npm run seed` | Cria um usuário para autenticação. |
| `npm run typecheck` | Verifica os tipos sem gerar arquivos. |
| `npm run build` | Compila o TypeScript para `dist/`. |
| `npm start` | Executa a API compilada. |

## Rotas principais

- `/` — login.
- `/home` — visão geral do estoque.
- `/Stock` — catálogo de produtos.
- `/movement` — histórico de movimentações.
- `/replacement` — reposição de estoque.
- `/systemConfig` — configurações do sistema.

As rotas de produtos, estoque, categorias e sessão exigem login. A API Express escuta na porta `3001` por padrão; ela não possui uma página inicial própria em `/`.

## Estrutura do repositório

```text
NexStock/
├── BackEnd/   # API Express, migrações e seed de usuário
└── frontend/  # Aplicação Next.js
```
