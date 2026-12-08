# Backup Mensal Automático (GitHub Actions → Gmail / Google Drive)

O workflow [backup-mensal.yml](../.github/workflows/backup-mensal.yml) roda automaticamente no **GitHub Actions** todo **dia 1º do mês às 03:00 (horário de Brasília)** — e também pode ser disparado manualmente quando você quiser.

Ele **não salva dados financeiros no repositório nem em artefatos públicos do GitHub**: envia tudo diretamente por e-mail criptografado (SSL) para o seu Gmail, sem precisar instalar nada no computador.

## O que é enviado no e-mail

A cada execução, você recebe um e-mail com o assunto `[Golfinho Gestão] Backup AAAA-MM-DD` contendo 4 anexos:

1. **`golfinho-completo-AAAA-MM-DD.sql.gz`**: backup completo do PostgreSQL no Neon (todas as tabelas, perfis e histórico de auditoria). Permite restaurar 100% do banco em qualquer PostgreSQL.
2. **`fechamentos-AAAA-MM-DD.csv`**: planilha pronta para abrir no Excel ou Google Sheets (separador `;` e acentos em português) com todos os fechamentos ativos.
3. **`despesas-AAAA-MM-DD.csv`**: planilha com todas as despesas manuais ativas.
4. **`contas-pagar-AAAA-MM-DD.csv`**: planilha com todas as contas a pagar ativas (em aberto e pagas).

---

## Configuração única (leva ~2 minutos, só no navegador)

### Passo 1 — Criar uma Senha de App no Gmail

1. Garanta que a **Verificação em duas etapas** está ativada na sua conta Google.
2. Acesse: https://myaccount.google.com/apppasswords
3. Em **Nome do app**, digite `Golfinho Backup` e clique em **Criar**.
4. Copie a senha de 16 letras que vai aparecer na tela (ex.: `abcd efgh ijkl mnop`).

> **Dica de segurança:** essa senha serve só para envio de e-mail e pode ser revogada a qualquer momento na sua conta Google. Nunca salve ela dentro do repositório Git.

---

### Passo 2 — Cadastrar os 3 Secrets no GitHub

No repositório do GitHub, vá em **Settings → Secrets and variables → Actions → New repository secret** e crie:

| Nome do Secret | O que colocar |
| --- | --- |
| `DATABASE_URL` | A string de conexão do Neon (de preferência a URL direta, sem `-pooler`, ex.: `postgresql://usuario:senha@ep-xxxx.sa-east-1.aws.neon.tech/neondb?sslmode=require`). |
| `BACKUP_GMAIL_USER` | Seu endereço do Gmail (ex.: `seuemail@gmail.com`). |
| `BACKUP_GMAIL_APP_PASSWORD` | A senha de 16 letras gerada no Passo 1 (com ou sem espaços). |

*(Opcional)* Por padrão, o backup é enviado para o próprio `BACKUP_GMAIL_USER`. Se quiser entregar em outro e-mail, crie em **Variables** (não Secret) a variável `BACKUP_EMAIL_TO`.

---

### Passo 3 — Testar agora

1. No GitHub, abra a aba **Actions**.
2. Clique em **Backup mensal por e-mail** na barra esquerda.
3. Clique em **Run workflow → Run workflow**.
4. Em cerca de 1 minuto, verifique sua caixa de entrada do Gmail.

---

## (Opcional) Salvar os anexos automaticamente no Google Drive

Se quiser que os anexos do e-mail caiam sozinhos numa pasta `Golfinho-Gestao-Backups` do seu **Google Drive**:

1. Acesse https://script.google.com com a mesma conta Google e clique em **Novo projeto**.
2. Apague o código inicial e cole o script abaixo:

```javascript
function salvarBackupsGolfinhoNoDrive() {
  const NOME_PASTA = 'Golfinho-Gestao-Backups';
  const NOME_LABEL = 'backup-salvo-drive';

  const label =
    GmailApp.getUserLabelByName(NOME_LABEL) ||
    GmailApp.createLabel(NOME_LABEL);

  const pastas = DriveApp.getFoldersByName(NOME_PASTA);
  const pastaRaiz = pastas.hasNext()
    ? pastas.next()
    : DriveApp.createFolder(NOME_PASTA);

  const threads = GmailApp.search(
    'subject:"[Golfinho Gestão] Backup" has:attachment -label:' + NOME_LABEL
  );

  for (const thread of threads) {
    for (const msg of thread.getMessages()) {
      const mes = Utilities.formatDate(msg.getDate(), 'America/Sao_Paulo', 'yyyy-MM');
      const subpastas = pastaRaiz.getFoldersByName(mes);
      const pastaMes = subpastas.hasNext()
        ? subpastas.next()
        : pastaRaiz.createFolder(mes);

      for (const anexo of msg.getAttachments()) {
        pastaMes.createFile(anexo);
      }
    }
    thread.addLabel(label);
  }
}
```

3. Clique em **Salvar** (ícone de disquete) e depois em **Executar** uma vez para autorizar o acesso ao seu Gmail e Google Drive.
4. No menu esquerdo do Apps Script, clique em **Acionadores** (ícone de relógio) → **Adicionar acionador**:
   - Função: `salvarBackupsGolfinhoNoDrive`
   - Origem do evento: **Baseado no tempo**
   - Tipo de acionador: **Contador de dias** (ex.: 1 vez por dia, entre 04h e 05h).
5. Salve. A partir daí, todo backup que chegar no Gmail é copiado automaticamente para `Golfinho-Gestao-Backups/AAAA-MM/` no seu Drive.

---

## Como restaurar o backup `.sql.gz` se um dia precisar

Se algum dia precisar restaurar o banco completo em um novo PostgreSQL (Neon, Railway ou local):

```bash
gunzip -c golfinho-completo-2026-12-08.sql.gz | psql "SUA_NOVA_DATABASE_URL"
```
