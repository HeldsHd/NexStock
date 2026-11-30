# NexStock Frontend

Interface web do NexStock desenvolvida com Next.js, React, TypeScript e Tailwind CSS.

## Executar

Na raiz do repositório:

```powershell
npm run dev
```

Ou somente o frontend:

```powershell
npm run dev --prefix frontend
```

A aplicação estará disponível em `http://localhost:3000`.

## Configuração da API

Por padrão, o frontend acessa `http://localhost:3001`. Para utilizar outra URL, crie `frontend/.env.local`:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:3001
```

As funcionalidades protegidas exigem sessão iniciada no backend. Sem autenticação, o frontend redireciona para `/`.

## Scripts

```text
npm run dev
npm run build
npm run start
npm run lint
```

Mais informações sobre banco, migrações, seed e execução completa estão no README da raiz do projeto.
