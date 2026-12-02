# Proffy API

API do Proffy, uma plataforma para conectar alunos e professores. O backend usa Fastify, TypeScript, PostgreSQL, Drizzle ORM, Zod e autenticação com JWT.

## Como executar

Pré-requisitos: Node.js, npm, Docker e Docker Compose.

```bash
git clone <url-do-seu-fork>
cd api-proffy-2026
npm install
```

Crie o arquivo de ambiente a partir do exemplo:

```powershell
Copy-Item .env.example .env
```

No macOS ou Linux, use `cp .env.example .env`. Troque `COOKIE_SECRET` e `JWT_TOKEN` por valores secretos próprios. O arquivo `.env` está ignorado pelo Git.

Inicie o banco, aplique as migrações e execute a API:

```bash
docker compose up -d
npm run db:migrate
npm run dev
```

A API estará em `http://localhost:3333` e a documentação interativa em `http://localhost:3333/docs`.

## Rotas

| Método | Rota | Acesso | Descrição |
| --- | --- | --- | --- |
| `POST` | `/users` | Pública | Cadastra um usuário |
| `POST` | `/sessions` | Pública | Autentica e gera um JWT |
| `POST` | `/classes` | Protegida | Cria uma aula para o usuário autenticado |

O login recebe o header `x-platform: mobile` e devolve `{ "token": "..." }` no JSON. Com `x-platform: web`, o token é enviado em um cookie `token` com `httpOnly`.

A rota protegida procura primeiro o cookie e depois o header `Authorization`. Envie no header somente o JWT, sem o prefixo `Bearer`.

## Exemplos de verificação

Primeiro, cadastre um usuário:

```bash
curl -i -X POST http://localhost:3333/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Maria Silva","email":"maria@example.com","password":"senha-segura","whatsapp":"31999999999"}'
```

### 1. Login com credenciais válidas

```bash
curl -i -X POST http://localhost:3333/sessions \
  -H "Content-Type: application/json" \
  -H "x-platform: mobile" \
  -d '{"email":"maria@example.com","password":"senha-segura"}'
```

Resposta esperada: `200 OK` com o token.

```json
{
  "token": "seu-jwt"
}
```

### 2. Criar aula com token válido

Substitua `SEU_JWT` pelo token retornado no login.

```bash
curl -i -X POST http://localhost:3333/classes \
  -H "Content-Type: application/json" \
  -H "Authorization: SEU_JWT" \
  -d '{"subject":"Matemática","cost":80,"schedule":[{"weekDay":1,"from":480,"to":720}]}'
```

Resposta esperada: `201 Created`. O `userId` é obtido do `sub` do JWT e não é recebido no body.

```json
{
  "classId": "uuid-da-aula"
}
```

### 3. Criar aula sem token

```bash
curl -i -X POST http://localhost:3333/classes \
  -H "Content-Type: application/json" \
  -d '{"subject":"Matemática","cost":80}'
```

Resposta esperada: `401 Unauthorized`, com corpo vazio. O handler da rota não é executado.

### 4. Criar aula com token inválido ou expirado

```bash
curl -i -X POST http://localhost:3333/classes \
  -H "Content-Type: application/json" \
  -H "Authorization: token-invalido" \
  -d '{"subject":"Matemática","cost":80}'
```

Resposta esperada: `401 Unauthorized`, com corpo vazio.

## Scripts

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia a API em desenvolvimento |
| `npm run db:generate` | Gera migrações Drizzle |
| `npm run db:migrate` | Executa as migrações pendentes |
| `npm run db:studio` | Abre o Drizzle Studio |

## Segurança

- O hook `checkRequestJWT` protege somente as rotas privadas.
- Erros de autenticação retornam `401` com corpo vazio.
- A função utilitária de usuário autenticado impede que handlers usem `request.user` sem validação.
- Senhas são armazenadas com Argon2.
- Segredos reais ficam no `.env`, que não deve ser versionado.
