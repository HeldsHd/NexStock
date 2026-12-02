<div align="center">

<img src="frontend/sources/titlepng.png" alt="Logo NexStock" width="360">

# NexStock

### Controle de estoque simples, organizado e acessível

Sistema web de gestão de estoque para lojas de roupas, desenvolvido como projeto em grupo do TCC do SENAI Forja.

</div>

---

## Sobre o projeto

O **NexStock** é uma aplicação web que reúne em um só lugar o cadastro de produtos, a consulta dos níveis de estoque e o registro de entradas e saídas. O projeto foi pensado para apoiar a rotina de pequenos comércios de roupas que precisam acompanhar seus produtos com mais clareza.

### Problema

Quando o estoque é controlado manualmente ou em registros separados, é mais difícil saber quais produtos estão disponíveis, identificar itens que precisam de reposição e consultar o histórico de alterações. Isso pode resultar em falta de produtos, compras em excesso e informações desatualizadas.

### Objetivo

Desenvolver um sistema centralizado e fácil de entender para organizar os produtos e acompanhar as movimentações do estoque, ajudando a equipe a consultar informações e tomar decisões de reposição.

### Público-alvo

- Proprietários e gestores de pequenas lojas de roupas.
- Funcionários responsáveis pelo cadastro e controle de produtos.
- Equipes que precisam registrar entradas, saídas e consultar o estoque.

## O que o sistema oferece

- **Acesso com login:** autenticação por sessão para acessar os recursos protegidos.
- **Segurança da conta:** troca de senha nas configurações e redefinição obrigatória para contas existentes após a migration correspondente.
- **Recuperação de senha:** redefinição direta em modo de teste local; em outros ambientes, solicitação ao administrador.
- **Lojas independentes:** cada conta tem seus próprios produtos, categorias e movimentações.
- **Visão geral:** resumo do estoque, movimentações recentes e itens que precisam de reposição.
- **Catálogo de produtos:** cadastro, consulta, edição e exclusão de produtos.
- **Informações do produto:** código, preço, quantidade, categoria, fornecedor, estoque mínimo e imagem.
- **Categorias:** consulta e cadastro de categorias.
- **Movimentações:** registro e consulta do histórico de entradas e saídas.
- **Reposição:** identificação de produtos com quantidade baixa ou zerada.
- **Interface responsiva:** páginas adaptadas para computador, tablet e celular.

> A redefinição direta funciona somente em modo de teste local. Fora desse modo, o usuário deve solicitar a troca ao administrador.

## Integrantes

- Bryan David
- Vinicius Lima
- Henrique

## Tecnologias

| Camada | Tecnologias |
| --- | --- |
| Interface | Next.js 16, React 19, TypeScript e Tailwind CSS 4 |
| API | Node.js, Express 5 e TypeScript |
| Banco de dados | PostgreSQL, compatível com hospedagem no Neon |
| Autenticação | Sessões HTTP, `express-session`, armazenamento de sessão no PostgreSQL e senhas protegidas com `bcryptjs` |

## Como o sistema funciona

O navegador carrega o frontend Next.js. O frontend envia requisições HTTP para a API Express, que valida a sessão, verifica os dados e consulta ou altera o PostgreSQL.

```text
Pessoa usuária
      │
      ▼
Frontend Next.js (http://localhost:3000)
      │ requisições HTTP e cookie de sessão
      ▼
API Express (http://localhost:3001)
      │ consultas parametrizadas
      ▼
PostgreSQL / Neon
```

O backend cria a sessão do usuário após o login e a armazena no PostgreSQL. As rotas protegidas verificam essa sessão antes de executar operações.

### Páginas do frontend

| Caminho | Conteúdo |
| --- | --- |
| `/` | Login |
| `/cadastro` | Cadastro de usuário |
| `/redefinir-senha` | Escolha de uma nova senha no modo de teste local |
| `/home` | Visão geral do estoque |
| `/Stock` | Catálogo de produtos |
| `/movement` | Histórico de movimentações |
| `/replacement` | Produtos que precisam de reposição |
| `/systemConfig` | Configurações e categorias |

As páginas internas e as rotas da API que acessam dados exigem autenticação.

### Principais rotas da API

O endereço-base padrão é `http://localhost:3001`.

| Método | Rota | Finalidade | Acesso |
| --- | --- | --- | --- |
| `POST` | `/cadastro` | Cadastrar usuário | Público |
| `POST` | `/login` | Iniciar sessão | Público |
| `POST` | `/senha/recuperar` | Iniciar recuperação de senha | Público |
| `POST` | `/senha/redefinir-teste` | Trocar senha diretamente no modo local de teste | Somente teste |
| `GET` | `/me` | Consultar usuário autenticado | Protegido |
| `PUT` | `/me` | Atualizar nome e e-mail do usuário autenticado | Protegido |
| `POST` | `/me/senha` | Trocar a senha da conta autenticada | Protegido |
| `POST` | `/logout` | Encerrar sessão | Protegido |
| `GET`, `POST` | `/categorias` | Listar e cadastrar categorias | Protegido |
| `PUT`, `DELETE` | `/categorias/:id` | Editar e excluir categoria | Protegido |
| `GET`, `POST` | `/produtos` | Listar e cadastrar produtos | Protegido |
| `GET`, `PUT`, `DELETE` | `/produtos/:id` | Consultar, editar e excluir produto | Protegido |
| `GET` | `/produtos/:id/imagem` | Consultar imagem armazenada | Protegido |
| `GET` | `/estoque` | Consultar quantidades em estoque | Protegido |
| `GET` | `/estoque/movimentacoes` | Consultar histórico | Protegido |
| `POST` | `/estoque/entrada` | Registrar entrada de produtos | Protegido |
| `POST` | `/estoque/saida` | Registrar saída de produtos | Protegido |

## Banco de dados

O projeto usa PostgreSQL e pode apontar para uma instância local ou para um banco no Neon. As migrations criam as tabelas-base e complementares:

| Tabela | Uso |
| --- | --- |
| `usuarios` | Nome, e-mail e hash da senha para autenticação |
| `produtos` | Dados de identificação, preço e quantidade dos produtos |
| `categorias` | Categorias disponíveis para os produtos |
| `movimentacoes` | Histórico de entradas e saídas, com quantidades e estoque antes/depois |
| `produto_imagens` | Imagem do produto ou endereço de imagem |
| `sessoes` | Sessões de login gerenciadas pelo backend |

As migrations ficam em [`BackEnd/migrations`](BackEnd/migrations) e são aplicadas em ordem pelo comando `npm run migrate --prefix BackEnd`. As tabelas `usuarios` e `produtos` são criadas pela migration inicial; não é necessário criar o esquema manualmente.

Cada usuário representa uma loja: os produtos, categorias e movimentações ficam associados à conta autenticada e não são compartilhados entre lojas. A migration `007_store_ownership.sql` associa os registros existentes ao usuário mais antigo antes de habilitar o isolamento.

## Como executar

### Pré-requisitos

- Node.js **20.9 ou superior** e npm.
- PostgreSQL local ou banco PostgreSQL no Neon.
- Acesso à internet para instalação inicial das dependências.

### 1. Baixar e instalar dependências

Na raiz do repositório:

```bash
npm run setup
```

O comando instala as dependências do backend e do frontend.

### 2. Configurar o backend

Crie o arquivo local de configuração a partir do exemplo:

```powershell
Copy-Item BackEnd\.env.example BackEnd\.env
```

Edite `BackEnd/.env`. Para Neon, copie a connection string fornecida pelo painel do Neon e mantenha o parâmetro SSL:

```dotenv
PORT=3001
DATABASE_URL=postgresql://USUARIO:SENHA@HOST/neondb?sslmode=require
SESSION_SECRET=gere-uma-chave-secreta-com-pelo-menos-32-caracteres
FRONTEND_URL=http://localhost:3000
PASSWORD_RESET_DELIVERY=console
```

Para PostgreSQL local, um exemplo de URL é:

```dotenv
DATABASE_URL=postgres://usuario:senha@localhost:5432/nexstock
```

Use os dados reais da sua instância. **Não publique, envie ou versione o arquivo `.env` nem compartilhe sua connection string ou senha.**

`SESSION_SECRET` deve ser uma chave aleatória com pelo menos 32 caracteres. Ela é usada para assinar os cookies de sessão.

Para testar **Esqueceu a senha?** localmente sem uma caixa de e-mail, mantenha `PASSWORD_RESET_DELIVERY=console`. Na tela de login, informe o e-mail da conta cadastrada e escolha uma nova senha na tela seguinte. Esse modo direto é recusado quando `NODE_ENV=production`.

### 3. Configurar o frontend (opcional)

O frontend usa `http://localhost:3001` por padrão. Se a API estiver em outro endereço, crie `frontend/.env.local`:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:3001
```

Depois de alterar essa variável, reinicie o frontend.

### 4. Criar as tabelas

Com `BackEnd/.env` configurado e o banco acessível, aplique as migrations:

```bash
npm run migrate --prefix BackEnd
```

O comando cria as tabelas-base e aplica as alterações necessárias para categorias, estoque mínimo, movimentações, imagens e autenticação. A migration `009_required_password_reset.sql` exige que as contas já existentes troquem a senha no próximo acesso; contas novas não são afetadas. Depois de aplicar essa migration uma vez, cada pessoa pode cadastrar sua nova senha em **Configurações > Senha**. As migrations podem ser executadas novamente.

### 5. Criar o usuário de acesso

Execute:

```bash
npm run seed --prefix BackEnd
```

Informe nome, e-mail e uma senha com pelo menos 12 caracteres. A senha é armazenada como hash, não em texto simples. Em seguida, use esse e-mail e senha na tela de login.

### 6. Iniciar a aplicação

Para iniciar frontend e backend juntos:

```bash
npm run dev
```

Ou abra dois terminais na raiz do repositório. No primeiro:

```bash
npm run dev:backend
```

No segundo:

```bash
npm run dev:frontend
```

Abra **[http://localhost:3000](http://localhost:3000)** no navegador e entre com o usuário criado no passo anterior.

## Comandos disponíveis

### Na raiz do projeto

| Comando | Descrição |
| --- | --- |
| `npm run setup` | Instala dependências de backend e frontend |
| `npm run dev` | Inicia frontend e backend juntos |
| `npm run dev:backend` | Inicia somente a API |
| `npm run dev:frontend` | Inicia somente o frontend |

### Backend (`BackEnd/`)

| Comando | Descrição |
| --- | --- |
| `npm run dev --prefix BackEnd` | Inicia a API em modo de desenvolvimento |
| `npm run migrate --prefix BackEnd` | Cria/atualiza o esquema do banco |
| `npm run seed --prefix BackEnd` | Cria um usuário de acesso |
| `npm run typecheck --prefix BackEnd` | Verifica os tipos TypeScript |
| `npm run build --prefix BackEnd` | Compila o backend para `dist/` |
| `npm start --prefix BackEnd` | Inicia o backend compilado |

### Frontend (`frontend/`)

| Comando | Descrição |
| --- | --- |
| `npm run dev --prefix frontend` | Inicia o frontend em desenvolvimento |
| `npm run build --prefix frontend` | Gera o build de produção |
| `npm run start --prefix frontend` | Inicia o build de produção |
| `npm run lint --prefix frontend` | Executa o ESLint |

## Estrutura do repositório

```text
NexStock/
├── BackEnd/
│   ├── migrations/       # Estrutura e evolução do banco PostgreSQL
│   ├── src/
│   │   ├── controllers/  # Regras das rotas da API
│   │   ├── middlewares/  # Autenticação e proteção de rotas
│   │   ├── routes.ts     # Endpoints da API
│   │   └── app.ts        # Configuração do Express e sessões
│   ├── migrate.ts        # Executor das migrations
│   └── seed.ts           # Criação interativa de usuário
├── frontend/
│   ├── app/              # Páginas da aplicação
│   ├── components/       # Componentes de interface
│   ├── lib/              # Comunicação com a API e utilitários
│   └── proxy.ts          # Proteção das páginas autenticadas
└── README.md
```

## Integrantes

- **Bryan Moreira**
- **Henrique Kamiski**
- **Vinicius Lima**

## Versionamento e colaboração

O projeto é versionado com Git e hospedado no GitHub. O repositório possui a branch principal `main`, a branch de desenvolvimento `Dev` e branches de trabalho dos integrantes. O histórico de commits registra contribuições e evolução do sistema.

## Escopo e observações

- O sistema foi desenvolvido para fins acadêmicos e demonstração de gestão de estoque.
- A redefinição direta por e-mail funciona somente em modo de teste local; em outros ambientes, solicite a troca ao administrador.
- Para execução local, o backend aceita a origem de frontend `http://localhost:3000` e configura o cookie de sessão para desenvolvimento. Uma publicação em produção exige revisar CORS, HTTPS e a configuração de cookies seguros.
