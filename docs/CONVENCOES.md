# Convenções de desenvolvimento

Preferências definidas pelo responsável em 07/11/2026. Este documento e o AGENTS.md acompanham o código entre computadores e orientam futuras sessões.

## Estrutura e responsabilidades

O projeto deve ser fácil de compreender, manter e evoluir para uso real. A estrutura cresce conforme a necessidade:

| Local | Responsabilidade |
| --- | --- |
| `frontend/src/pages/` | Coordenar telas e conectar seus componentes. |
| `frontend/src/components/` | Partes da interface; subpastas por módulo quando fizer sentido. |
| `frontend/src/services/` | Acesso ao armazenamento local e, futuramente, à API. |
| `frontend/src/types/` | Entidades e contratos TypeScript compartilhados. |
| `frontend/src/utils/` | Funções independentes da interface e do armazenamento. |
| `frontend/tests/` | Testes automatizados de regras e comportamentos relevantes. |
| `docs/` | Requisitos, decisões, convenções e continuidade do trabalho. |
| `backend/` | API futura; criar quando começar essa etapa. |

Separar responsabilidades quando um arquivo concentrar tarefas distintas. Não adotar um limite arbitrário de linhas: priorizar leitura clara, nomes explícitos e funções focadas. Evitar JSX comprimido e código duplicado. Reutilizar partes existentes quando forem adequadas; criar abstrações compartilhadas quando houver necessidade concreta.

## Entregas compreensíveis

Antes de um bloco relevante, explicar objetivo e arquivos envolvidos. Depois, informar o que mudou, o papel de cada arquivo, como os dados circulam, verificações executadas e pendências. Manter o usuário no controle das decisões do produto. Atualizar o andamento com fatos verificados.

## Conventional Commits

Formato: `tipo(escopo): descrição curta em português`. Escopo opcional, como `fechamentos`, `despesas` ou `dashboard`.

| Tipo | Quando usar |
| --- | --- |
| `feat` | Nova funcionalidade ou capacidade do produto. |
| `fix` | Correção de comportamento incorreto. |
| `refactor` | Organização interna sem mudar comportamento. |
| `docs` | Documentação. |
| `test` | Inclusão ou ajuste de testes. |
| `style` | Formatação do código sem alterar comportamento. |
| `chore` | Manutenção que não se enquadra nos demais tipos. |
| `build` | Sistema de build, ferramentas e dependências relacionadas. |
| `ci` | Automação de integração e entrega. |
| `perf` | Melhoria de desempenho. |

Exemplos:

```text
feat(despesas): adiciona cadastro com persistência local
fix(fechamentos): impede duplicação por data
refactor(fechamentos): separa formulário e histórico
test(fechamentos): cobre datas inválidas
docs: registra convenções do projeto
chore: atualiza regras do gitignore
```

`style` significa formatação do código; ajustes visuais do produto podem ser `feat` ou `fix`. Usar `!` após tipo/escopo e explicar a incompatibilidade no corpo quando houver mudança incompatível.

Cada commit deve ter uma finalidade coerente, com revisão do diff e dos arquivos preparados e verificações proporcionais. Testes e documentação ligados à funcionalidade podem acompanhar o mesmo commit. Não incluir dados reais, credenciais, node_modules ou builds. Não reescrever histórico publicado nem usar push forçado sem autorização explícita.

Antes de trocar de computador: revisar, fazer commit e push. No outro computador: conferir status e fazer pull. Regras salvas apenas localmente não chegam ao outro ambiente.
