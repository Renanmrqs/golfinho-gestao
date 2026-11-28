# Publicação na Vercel + Neon — Golfinho Gestão

Este repositório está configurado para publicar **frontend (Vite + React)** e **API (FastAPI em Python)** juntos no mesmo projeto da Vercel:

- [vercel.json](../vercel.json): compila `frontend/dist` como site estático e encaminha `/api/*`, `/health` e `/health/ready` para a função Python.
- [api/index.py](../api/index.py): expõe `app` do FastAPI a partir de `backend/`.
- [requirements.txt](../requirements.txt): dependências enxutas de produção do runtime Python da Vercel.
- Quando `VERCEL=1` (definido automaticamente pela Vercel), o SQLAlchemy usa `NullPool` para não reter conexões ociosas entre invocações serverless.

---

## 1. Preparar o banco no Neon antes de publicar

1. **Separar desenvolvimento de produção (recomendado):** crie um projeto ou database próprio no Neon para dados reais da peixaria, mantendo o banco de desenvolvimento separado para testes.
2. **Aplicar migrações e cadastrar os 4 perfis** (a partir do seu computador, usando a **URL direta** do Neon em `DATABASE_URL` temporariamente):
   ```powershell
   cd backend
   .venv\Scripts\python.exe -m alembic upgrade head
   .venv\Scripts\python.exe -m alembic current
   .venv\Scripts\python.exe -m app.bootstrap_perfis
   ```
   `alembic current` deve exibir `0004 (head)`.
3. **Pegar a URL com Pooler para a Vercel:** no painel do Neon, marque a opção **Connection pooling** (o host termina com `-pooler` antes da região) e copie a string com `?sslmode=require`.
4. **Conferir backup e restauração:** no painel do Neon (*Restore* / *Branches*), verifique a janela de restauração (*Point-in-Time Restore*) habilitada na sua conta e teste criar uma branch de recuperação a partir de um instante anterior para saber exatamente como restaurar dados em caso de erro operacional.

---

## 2. Gerar o hash da senha da peixaria

No seu computador, rode:

```powershell
cd backend
.venv\Scripts\python.exe -m app.senhas
```

Digite uma senha combinada entre os sócios (mínimo de 6 caracteres) e copie o hash gerado (`scrypt-v1$...`). Nunca salve a senha nem o hash no Git.

---

## 3. Criar o projeto na Vercel

1. Acesse https://vercel.com/new e importe o repositório `Renanmrqs/golfinho-gestao`.
2. **Root Directory:** mantenha a **raiz do repositório** (`.`) — não mude para `frontend/`, pois o `vercel.json` na raiz já coordena tanto o `frontend/` quanto o `api/index.py`.
3. Em **Environment Variables**, cadastre as 3 variáveis abaixo (marque *Production*):

| Variável | Valor |
| :--- | :--- |
| `DATABASE_URL` | Sua URL **pooled (`-pooler`)** do Neon com `?sslmode=require` |
| `ACCESS_PASSWORD_HASH` | O hash `scrypt-v1$...` gerado no passo 2 |
| `AUTH_ORIGINS` | O domínio HTTPS do projeto na Vercel, ex.: `https://golfinho-gestao.vercel.app` |
| `GEMINI_API_KEY` *(opcional)* | Chave gratuita do [Google AI Studio](https://aistudio.google.com/apikey) para habilitar a leitura de fotos de caderno/cupons |

*(Observação: se você ainda não souber o subdomínio exato antes do primeiro deploy, publique com um valor provisório, copie a URL final gerada pela Vercel, atualize `AUTH_ORIGINS` em **Settings → Environment Variables** e clique em **Redeploy**.)*

`AUTH_COOKIE_SECURE` já tem padrão `true` no código (exigindo HTTPS), por isso o cookie `HttpOnly` + `SameSite=Strict` funcionará com segurança no mesmo domínio.

---

## 4. Checklist pós-deploy (no celular e no PC)

1. Abra `https://SEU-DOMINIO.vercel.app/health/ready` → deve responder `{"status":"ok"}`.
2. Abra `https://SEU-DOMINIO.vercel.app` no celular:
   - Digite a senha, escolha seu perfil e teste criar/excluir um registro fictício antes de liberar para valores reais.
   - Confira `Trocar perfil` e `Sair`.
3. Se precisar trocar a senha no futuro (ex.: perda de celular), gere um novo hash com `python -m app.senhas`, atualize `ACCESS_PASSWORD_HASH` na Vercel e faça **Redeploy** — todas as sessões anteriores serão invalidadas imediatamente.
