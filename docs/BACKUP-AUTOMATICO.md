# Backup Mensal Automático (GitHub Actions → Google Drive)

O workflow [backup-mensal.yml](../.github/workflows/backup-mensal.yml) roda automaticamente no **GitHub Actions** todo **dia 1º do mês às 03:00 (horário de Brasília)** — e também pode ser disparado manualmente quando você quiser.

Ele **não salva dados financeiros no repositório nem em artefatos públicos do GitHub**: envia tudo diretamente para uma pasta privada no seu Google Drive.

## O que é salvo no Google Drive

A cada execução, o workflow cria uma subpasta `Golfinho-Gestao-Backups/AAAA-MM/` contendo:

1. **`golfinho-completo-AAAA-MM-DD.sql.gz`**: backup completo do PostgreSQL no Neon (todas as tabelas, perfis e histórico de auditoria). Permite restaurar 100% do banco em qualquer PostgreSQL.
2. **`fechamentos-AAAA-MM-DD.csv`**: planilha pronta para abrir no Excel ou Google Sheets (separador `;` e acentos em português) com todos os fechamentos ativos.
3. **`despesas-AAAA-MM-DD.csv`**: planilha com todas as despesas manuais ativas.
4. **`contas-pagar-AAAA-MM-DD.csv`**: planilha com todas as contas a pagar ativas (em aberto e pagas).

---

## Configuração única (leva ~3 minutos)

### Passo 1 — Gerar a credencial do Google Drive com `rclone`

No seu computador (Windows PowerShell):

1. Instale o `rclone` (se ainda não tiver):
   ```powershell
   winget install Rclone.Rclone
   ```
2. Feche e abra o terminal, e rode:
   ```powershell
   rclone authorize "drive"
   ```
3. O navegador vai abrir para você fazer login na sua conta Google e autorizar o acesso.
4. Ao concluir, o terminal vai imprimir um JSON parecido com `{"access_token":"...","token_type":"Bearer","refresh_token":"...","expiry":"..."}`.
5. Monte o bloco abaixo substituindo `COLE_O_JSON_AQUI` pelo JSON completo que o terminal mostrou:

```ini
[gdrive]
type = drive
token = COLE_O_JSON_AQUI
```

> **Dica de segurança:** use a mesma conta Google onde quer guardar os backups. Nunca salve esse texto dentro do repositório Git.

---

### Passo 2 — Cadastrar os 2 Secrets no GitHub

No repositório do GitHub, vá em **Settings → Secrets and variables → Actions → New repository secret** e crie:

| Nome do Secret | O que colocar |
| --- | --- |
| `DATABASE_URL` | A string de conexão do Neon (de preferência a URL direta, sem `-pooler`, ex.: `postgresql://usuario:senha@ep-xxxx.sa-east-1.aws.neon.tech/neondb?sslmode=require`). |
| `RCLONE_CONFIG_GDRIVE` | O bloco `[gdrive]` inteiro montado no Passo 1. |

*(Opcional)* Se quiser mudar o nome da pasta no Google Drive, crie em **Variables** (não Secret) a variável `GDRIVE_BACKUP_DIR` (padrão: `Golfinho-Gestao-Backups`).

---

### Passo 3 — Testar agora

1. No GitHub, abra a aba **Actions**.
2. Clique em **Backup mensal para Google Drive** na barra esquerda.
3. Clique em **Run workflow → Run workflow**.
4. Em cerca de 1 minuto, verifique no seu Google Drive a pasta `Golfinho-Gestao-Backups/AAAA-MM/`.

---

## Como restaurar o backup `.sql.gz` se um dia precisar

Se algum dia precisar restaurar o banco completo em um novo PostgreSQL (Neon, Railway ou local):

```bash
gunzip -c golfinho-completo-2026-12-01.sql.gz | psql "SUA_NOVA_DATABASE_URL"
```
