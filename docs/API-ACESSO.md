# Acesso e perfis — backend

Implementação de 19/11/2026, com tela React integrada. Uma instalação, uma senha de entrada e quatro perfis operacionais:
Renan, Jean, Vonei e Elian, com permissões iguais. O nome selecionado informa autoria; não é
uma identidade individual comprovada. Não existe cadastro público ou multiempresa.

## Como funciona

1. O aparelho envia a senha para `POST /api/v1/acesso/entrar`.
2. O servidor verifica o hash scrypt (N=32768, r=8, p=3, salt de 16 bytes) e cria uma sessão
   com token aleatório de 256 bits.
3. O navegador recebe cookie HttpOnly; o banco guarda apenas SHA-256 do token.
4. O aparelho consulta os perfis e seleciona um. A escolha fica na sua sessão no servidor.
5. A dependência `perfil_autorizado` exige sessão válida e perfil ativo nas futuras operações
   financeiras. Não aceitar autoria informada livremente no corpo de um fechamento.

Cada aparelho tem sua sessão. O cookie persiste por **365 dias** por padrão (`AUTH_SESSION_DAYS`
aceita 1 a 365 dias) e é **renovado automaticamente** em `GET /api/v1/acesso/sessao` sempre que
passa pelo menos 1 dia desde a última renovação — quem entra uma vez no celular e usa o sistema
não precisa digitar a senha novamente. Sair revoga a sessão no banco e remove o cookie. Alterar o
hash da senha e reiniciar todos os processos da API invalida as sessões anteriores. A revogação é
conferida em cada requisição, inclusive se alguém reapresentar o cookie.

## Configurar e executar

Em `backend/`:

```powershell
.venv\Scripts\python.exe -m alembic upgrade head
.venv\Scripts\python.exe -m app.bootstrap_perfis
.venv\Scripts\python.exe -m app.senhas
```

O último comando pede e confirma uma senha de 6 a 256 caracteres sem exibi-la. Copie a linha
`ACCESS_PASSWORD_HASH='...'` que ele gera para `backend/.env` local. Não copie a senha em texto,
não envie hash ou senha para o chat/Git. Sem configuração, a entrada retorna 503.

Para desenvolvimento HTTP local, acrescente ao `.env`:

```dotenv
AUTH_COOKIE_SECURE=false
AUTH_SESSION_DAYS=365
AUTH_ORIGINS=["http://localhost:5173"]
```

Inicie ou reinicie a API:

```powershell
.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

Em outro terminal, execute `npm run dev` em `frontend/` e abra http://localhost:5173.
O Vite usa porta fixa 5173 e proxy `/api` para `127.0.0.1:8000`. Entre com a senha configurada,
escolha um dos quatro nomes e use Trocar perfil/Sair no topo. Recarregar consulta a sessão
mantida pelo cookie. Falha de conexão oferece nova tentativa; senha/token não vão ao localStorage.
A expiração esconde a aplicação e pede nova entrada, preservando formulários montados na mesma aba.
Trocar perfil ou sair pede confirmação se houver formulário alterado; falha na saída mantém a tela.
Nenhum registro financeiro é removido ao sair. As finanças continuam demonstrativas e locais,
compartilhadas entre os perfis que usam esse navegador, sem autoria financeira persistida ainda.

Em HTTPS, `AUTH_COOKIE_SECURE=true` (padrão). A publicação deve manter frontend e API no mesmo
site, preferencialmente mesma origem com proxy `/api`, pois o cookie usa SameSite=Strict.
Não misturar `localhost` e `127.0.0.1` nos endereços do frontend/API. CORS aceita somente as
origens exatas configuradas e permite credenciais. Cookies têm caminho `/api`.

## Contrato HTTP

| Método | Caminho após `/api/v1/acesso` | Entrada | Resultado |
| --- | --- | --- | --- |
| POST | `/entrar` | `{"senha":"..."}` | Cookie, expiração e perfil inicialmente nulo |
| GET | `/sessao` | Cookie | Expiração e perfil ativo selecionado, ou nulo |
| GET | `/perfis` | Cookie | IDs e nomes dos perfis ativos |
| PUT | `/perfil` | Cookie e `{"perfil_id":"UUID"}` | Seleciona/troca perfil e retorna sessão |
| POST | `/sair` | Cookie | Revoga sessão; 204 |

Todos os POST/PUT exigem `Origin` permitido e `X-Golfinho-Request: 1`, inclusive a entrada,
protegendo contra CSRF. O futuro cliente React usará `credentials: 'include'` e esses cabeçalhos
nas mutações. Respostas de acesso usam `Cache-Control: no-store`. Erros de validação não ecoam
o valor recebido, para não expor senhas. Falhas de banco respondem 503 sem detalhes de conexão.

401: senha inválida ou sessão ausente/expirada/revogada. 403: origem inválida ou perfil ativo
ainda não selecionado nas operações protegidas. 404: perfil inexistente/inativo na seleção.
422: corpo inválido. 429: dez falhas seguidas de senha na instalação no último 1 minuto; aguardar
60 segundos (`Retry-After: 60`). Um acesso bem-sucedido limpa imediatamente as tentativas anteriores.
O limite é global e persistente no PostgreSQL, serializado por lock transacional, não por memória
de um processo nem por IP fornecido pelo cliente.

## Recuperação e limites

Se esquecer a senha, quem administra o servidor executa novamente `python -m app.senhas`,
substitui o hash no ambiente e reinicia todos os processos. Isso encerra os acessos antigos.
Não há recuperação por e-mail, painel administrativo de sessões ou autenticação individual.
Sessões expiradas/revogadas permanecem armazenadas; política de limpeza é pendência operacional.

Testes HTTP usam PostgreSQL em schema descartável e transação revertida: entrada, seleção,
troca, isolamento entre aparelhos, logout/replay, expiração, rotação de senha, perfil inativo,
CSRF, cookie seguro, limite de tentativas e validação sem eco de senha. A migração 0002 adiciona
`sessoes` e `tentativas_acesso`; não altera perfis ou lançamentos existentes. O serviço de
Fechamentos grava o perfil e a referência interna da sessão nos eventos desde 26/11/2026.

Tela de acesso/seleção integrada. Ainda faltam conexão do React à API de Fechamentos,
operações dos demais módulos e preparação de publicação (incluindo HTTPS e recuperação dos dados). O proxy do
Vite funciona no desenvolvimento; produção precisa de proxy `/api` no servidor de hospedagem.
Este bloco não libera uso financeiro real.
