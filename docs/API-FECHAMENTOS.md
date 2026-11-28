# API de Fechamentos

## Contrato implementado em 26/11/2026

As rotas exigem sessão válida e perfil ativo, conforme [API-ACESSO.md](API-ACESSO.md).
POST, PUT e DELETE também exigem a origem configurada e `X-Golfinho-Request: 1`.

| Método e caminho | Entrada | Sucesso |
| --- | --- | --- |
| GET `/api/v1/fechamentos` | `inicio` e `fim` opcionais e inclusivos | 200 com lista de registros ativos, do mais recente para o mais antigo |
| POST `/api/v1/fechamentos` | `data` e os três valores | 201 com o registro |
| PUT `/api/v1/fechamentos/{id}` | Os valores (ou `apenas_total`), `data` opcional e `versao` consultada | 200 com o registro atualizado |
| DELETE `/api/v1/fechamentos/{id}?versao=1` | Versão consultada na query | 204 |

Datas de negócio usam AAAA-MM-DD. Os campos `dinheiro_centavos`, `pix_centavos` e
`cartao_centavos` são inteiros não negativos e a soma tem limite de 9.007.199.254.740.991.
A resposta inclui `id`, `data`, os três valores, `apenas_total`, `total_centavos`, `versao`, os IDs
`criado_por_id` e `atualizado_por_id` e os instantes `criado_em` e `atualizado_em`.
A data pode ser corrigida na edição (respeitando unicidade da data ativa, retornando `409` se o destino já estiver ocupado) e a exclusão lógica libera a data para outro cadastro.

Os erros seguem o formato `{"detail": "..."}` usado no acesso. Data já ocupada e versão
desatualizada retornam 409. Para localizar o fechamento que ocupa uma data, consultar a
lista com `inicio` e `fim` iguais. Edição ou exclusão de registro ausente ou inativo retorna 404.
O evento de histórico e a alteração são confirmados na mesma transação. A consulta pública
de eventos, paginação e integração React ficam para etapas posteriores.

## Proposta original de 09/11/2026

As seções abaixo preservam o desenho inicial. Para integrar clientes, usar o contrato
implementado acima e o OpenAPI da aplicação.

Atualização de 19/11/2026: modelos/migrações de base existentes, Neon de desenvolvimento verificado
e acesso/sessões implementados no backend ([API-ACESSO.md](API-ACESSO.md)). Rotas/serviço financeiro
e integração React permanecem pendentes; o parágrafo datado de 09/11 abaixo é histórico.

09/11/2026. Desenho técnico para orientar a primeira implementação; não há API, tabelas ou migrações executadas. Decisões já aprovadas: FastAPI, quatro perfis com permissões operacionais iguais, acesso autenticado com sessão mantida, seleção de perfil, exclusão lógica com histórico e primeira versão online. As escolhas técnicas abaixo são a proposta do bloco atual, sem representar regras validadas em entrevista.

## 1. Escopo deste bloco

Uma instalação atende a Peixaria Golfinho. Não criar multiempresa, cadastro público, assinaturas ou aplicativo agora. A base deve separar configuração de identidade visual das regras de negócio. A identidade atual foi considerada genérica pelo usuário; revisão visual deliberadamente adiada para uma etapa própria, sem considerar o estilo atual definitivo.

Primeiro fluxo completo: criar, consultar, corrigir e excluir logicamente Fechamentos, com autoria informada e histórico. Autenticação é pré-requisito para acesso operacional. Enquanto seu mecanismo estiver pendente, testes de serviços podem usar contexto fictício injetado; não publicar rotas financeiras com autenticação simulada nem criar bypass de produção.

## 2. Modelo de dados

### perfis

Identifica qual dos quatro sócios foi selecionado; não armazena senha individual nem substitui a sessão autenticada.

| Coluna | Tipo PostgreSQL | Regra |
| --- | --- | --- |
| id | UUID | Chave primária estável |
| nome | VARCHAR(80) | Obrigatório, sem texto vazio |
| ativo | BOOLEAN | Obrigatório, padrão true |
| criado_em | TIMESTAMPTZ | Atribuído pelo servidor |

Cadastrar os quatro nomes via configuração/rotina controlada, sem dados pessoais em fixtures ou commits. Desativar perfil em vez de apagar quando já tiver autoria vinculada. Não criar tela pública para cadastrar perfis. As consultas/ações de perfil também exigem sessão autenticada.

### fechamentos

| Coluna | Tipo PostgreSQL | Regra |
| --- | --- | --- |
| id | UUID | Chave primária gerada no servidor |
| data | DATE | Data operacional obrigatória; imutável durante edição |
| dinheiro_centavos | BIGINT | Inteiro não negativo, obrigatório |
| pix_centavos | BIGINT | Inteiro não negativo, obrigatório |
| cartao_centavos | BIGINT | Inteiro não negativo, obrigatório |
| versao | INTEGER | Começa em 1; incrementa em cada alteração/exclusão |
| criado_por_id | UUID FK perfis | Perfil informado na criação |
| atualizado_por_id | UUID FK perfis | Perfil da última alteração; inicialmente o criador |
| criado_em | TIMESTAMPTZ | Horário do servidor |
| atualizado_em | TIMESTAMPTZ | Horário do servidor |
| excluido_em | TIMESTAMPTZ NULL | NULL identifica registro ativo |
| excluido_por_id | UUID FK perfis NULL | Preenchido junto com excluido_em |

Não salvar total: calcular a soma dos três componentes. Não separar cartão em crédito/débito. Proposta de representação: centavos inteiros no JSON e BIGINT no banco, preservando a convenção atual do frontend. Zero continua permitido. Não aceitar float, booleano, string numérica ou valor fracionário como centavos.

Restrições no banco: componentes >= 0; soma <= 9.007.199.254.740.991; versão >= 1; exclusão com autor/data preenchidos em conjunto; FKs sem exclusão em cascata dos perfis. O teto da soma é técnico para compatibilidade com JavaScript, não um limite comercial validado. Totais acumulados também devem respeitar a precisão do contrato e rejeitar overflow em vez de arredondar.

Proposta para recadastro após exclusão: um fechamento ATIVO por data. Registro excluído permanece no histórico, mas deixa a data disponível para novo cadastro com outro ID. Não restaurar automaticamente nem reaproveitar o registro antigo. Implementar unicidade com índice parcial:

```sql
CREATE UNIQUE INDEX uq_fechamentos_data_ativa
ON fechamentos (data)
WHERE excluido_em IS NULL;
```

Essa regra resolve o cadastro simultâneo no banco; consultar antes de inserir ajuda a mensagem, mas não substitui o índice. Se futuramente a implantação for multiempresa, o modelo e todas as autorizações precisam ser revistos antes de incluir outras empresas.

### eventos_fechamento

Histórico simples por operação; não implementar event sourcing. A tabela de fechamentos continua sendo o estado atual.

| Coluna | Tipo PostgreSQL | Regra |
| --- | --- | --- |
| id | UUID | Chave primária |
| fechamento_id | UUID FK fechamentos | Sem exclusão em cascata |
| acao | VARCHAR(16) | CHECK criar/editar/excluir |
| perfil_id | UUID FK perfis | Perfil selecionado validado pelo servidor |
| sessao_referencia | UUID | Identificador interno não secreto da sessão autorizada |
| ocorrido_em | TIMESTAMPTZ | Horário do servidor |
| antes | JSONB NULL | Snapshot dos campos de negócio, versão e estado de exclusão |
| depois | JSONB | Snapshot após a operação |

Criar: antes NULL. Editar/excluir: antes e depois preservados. Não gravar cookie, token, senha ou segredo no evento. Definir relação com a tabela de sessões quando o mecanismo de autenticação for desenhado. Referência não secreta deve continuar interpretável após expirar a sessão. Nome selecionado é autoria informada; não prova qual pessoa estava fisicamente usando o aparelho.

Alteração e evento são gravados na MESMA transação: falha no histórico deve desfazer a mudança. Sem endpoint para editar/apagar eventos. Retenção e acesso administrativo ao histórico ainda precisam de política antes de uso real.

## 3. Contexto de acesso

O navegador autentica uma vez e mantém sessão conforme a política que será definida. Cada requisição exige sessão válida, não revogada, e perfil ativo pertencente ao contexto autorizado da instalação. Proposta: enviar perfil selecionado em `X-Perfil-Id`; o servidor valida e monta o contexto para os serviços. Nunca aceitar autor, horário ou sessão por campos do JSON financeiro.

Ausência de sessão: 401. Perfil ausente/inativo/não permitido: 403. Todos os quatro perfis válidos têm as mesmas permissões operacionais. Selecionar perfil não cria sessão e não torna a API pública. O desenho de cookies, proteção CSRF, origens, expiração e recuperação será concluído no bloco de acesso, sem improvisar autenticação neste contrato.

## 4. Campos e respostas

API em `/api/v1`. JSON usa camelCase para acompanhar o frontend; Python e banco usam snake_case internamente. Datas de negócio usam `AAAA-MM-DD`; instantes usam ISO 8601 em UTC com `Z`. A interface exibe data/moeda no padrão brasileiro e horários em America/Sao_Paulo.

Criação:

```http
POST /api/v1/fechamentos
Content-Type: application/json
X-Perfil-Id: 11111111-1111-4111-8111-111111111111
```

```json
{
  "data": "2026-11-09",
  "dinheiroCentavos": 15000,
  "pixCentavos": 25000,
  "cartaoCentavos": 10000
}
```

Todos os campos obrigatórios. Aceitar apenas datas reais entre 0001-01-01 e 9999-12-31. Proposta inicial: não acrescentar bloqueio de data futura em Fechamentos neste bloco, pois não foi definido com o responsável; reavaliar antes da operação. Campos extras como total/autor são rejeitados, não ignorados silenciosamente.

Resposta 201, com cabeçalho Location para o registro:

```json
{
  "id": "22222222-2222-4222-8222-222222222222",
  "data": "2026-11-09",
  "dinheiroCentavos": 15000,
  "pixCentavos": 25000,
  "cartaoCentavos": 10000,
  "totalCentavos": 50000,
  "versao": 1,
  "criadoPor": { "id": "11111111-1111-4111-8111-111111111111", "nome": "Perfil de exemplo" },
  "atualizadoPor": { "id": "11111111-1111-4111-8111-111111111111", "nome": "Perfil de exemplo" },
  "criadoEm": "2026-11-09T15:00:00Z",
  "atualizadoEm": "2026-11-09T15:00:00Z"
}
```

IDs, nomes, valores e horários acima são fictícios. A entidade atual do frontend contém só quatro campos; integração exigirá DTO de API e adaptação do serviço, sem fingir que persistência local e servidor têm o mesmo contrato.

## 5. Operações

| Método e caminho | Entrada | Sucesso |
| --- | --- | --- |
| POST /fechamentos | Campos de criação | 201 com registro |
| GET /fechamentos | inicio/fim opcionais; limite/offset | 200 com lista paginada |
| GET /fechamentos/{id} | UUID | 200 com registro ativo |
| PATCH /fechamentos/{id} | versao obrigatória e pelo menos um componente | 200 com registro e versão incrementada |
| DELETE /fechamentos/{id}?versao=1 | UUID e versão esperada obrigatória | 204 sem corpo |

Todos os caminhos incluem o prefixo `/api/v1`. PATCH aceita valores de dinheiro/pix/cartão presentes, rejeita null, campos extras, alteração da data e requisição sem componente. Validar a soma do estado resultante, não apenas os campos enviados.

Listagem: limites inclusivos por data; sem início/fim inclui todas as datas ativas. `limite` padrão 50, entre 1 e 100; `offset` padrão 0, inteiro não negativo. Ordem `data DESC, id DESC`. Retorno `{ "itens": [...], "total": 1, "limite": 50, "offset": 0 }`, com total de registros ativos do período, não soma financeira. Período inválido/invertido retorna 422. Lista vazia retorna 200 e itens vazios. Paginação por offset é suficiente inicialmente, sem prometer snapshot estável entre páginas sob alterações concorrentes.

GET por ID excluído retorna 404 nas consultas operacionais; não expor registros excluídos por filtro público. Histórico será separado das listas operacionais, protegido pelo mesmo acesso, com interface/rota em etapa posterior.

## 6. Conflitos, reenvios e falhas

Não sobrescrever edição de outro aparelho silenciosamente. Atualizar/excluir somente onde ID, versão esperada e estado ativo coincidirem, com verificação atômica no banco. Duas edições da versão 1: uma passa para versão 2; a outra recebe 409 `VERSAO_DESATUALIZADA`. A interface mantém o preenchimento e pede recarregar/conferir, sem aplicar a versão antiga automaticamente.

POST com data ativa existente: 409 `FECHAMENTO_JA_EXISTE`, com ID existente autorizado para oferecer edição. Não converter um novo cadastro em edição automaticamente.

Se a conexão cair após envio, a operação pode ter sido concluída no servidor. Mostrar estado “Não foi possível confirmar o salvamento”, preservar campos e consultar antes de tentar novamente. POST reenviado não cria segundo ativo pela data única. PATCH reenviado com versão antiga conflita; consultar antes de decidir se precisa de nova edição. DELETE reenviado pode retornar 404 porque o registro já foi excluído; confirmar pela consulta, sem novo evento de exclusão. A unicidade por data não equivale a idempotência completa: não repetir POST automaticamente, especialmente após exclusão/recadastro concorrente. Fila offline e garantia de reexecução exata estão fora desta versão.

Formato comum de erro, incluindo validações normalizadas por handler:

```json
{
  "erro": {
    "codigo": "FECHAMENTO_JA_EXISTE",
    "mensagem": "Já existe um fechamento nesta data. Abra o registro para editar.",
    "detalhes": { "fechamentoId": "22222222-2222-4222-8222-222222222222" }
  }
}
```

| Status | Uso |
| --- | --- |
| 401 | Sessão ausente/expirada/revogada |
| 403 | Perfil ausente/inativo/não permitido |
| 404 | Registro operacional não encontrado |
| 409 | Data duplicada ou versão desatualizada |
| 422 | JSON/campos/parâmetros inválidos; detalhes por campo sem ecoar valores sensíveis |
| 500/503 | Falha interna/indisponibilidade; mensagem genérica e logs internos seguros |

Não retornar SQL, stack trace ou texto bruto de exceção. Capturar conflito de unicidade e fazer rollback antes de consultar o ID existente.

## 7. Critérios de aceite da implementação futura

- Criar e recarregar preserva componentes e calcula total exato, inclusive zero.
- Duplicação por data e duas criações simultâneas produzem um único ativo.
- Datas inválidas, campos extras, null, booleanos, floats/strings de centavos, negativos e soma acima do teto são rejeitados sem gravação/evento.
- Edição mantém data/ID/criador; muda versão, último autor e instante; concorrência não perde atualização silenciosamente.
- Exclusão retira da consulta e do faturamento; mantém dados/evento; recadastro na data usa novo ID.
- Falha ao gravar histórico provoca rollback do fechamento; testes de integração usam PostgreSQL, inclusive índice parcial e concorrência.
- Sem sessão/perfil válido não há leitura nem escrita; perfil de outra instalação/contexto não é aceito.
- Testes de filtros/paginação e erros de rede confirmam o contrato; frontend não anuncia sucesso antes da confirmação.
- Migração inicial sobe uma base vazia; alteração e rollback de migrações são avaliados em base descartável. Nunca testar rollback destrutivo em dados operacionais.

## 8. Arquivos do próximo bloco de implementação

Começar somente pelos arquivos necessários: configuração e sessão de banco; modelos de perfis/fechamentos/eventos; schemas; serviço transacional; rotas; configuração Alembic/migração inicial; testes de serviço e integração. Dependências de acesso devem ter contrato claro e implementação segura antes da publicação. Não criar antecipadamente arquivos vazios para módulos futuros.

## Referências técnicas

- [PostgreSQL: índices parciais e unicidade condicional](https://www.postgresql.org/docs/current/indexes-partial.html)
- [PostgreSQL: isolamento e operações concorrentes](https://www.postgresql.org/docs/current/transaction-iso.html)
- [FastAPI: atualização parcial](https://fastapi.tiangolo.com/tutorial/body-updates/)
- [SQLAlchemy: delimitação de transações](https://docs.sqlalchemy.org/en/20/orm/session_transaction.html)
