# API — proposta para discussão

Atualização de 19/11/2026: autenticação por senha da instalação, sessão mantida e seleção de
perfil implementadas no backend, conforme [API-ACESSO.md](API-ACESSO.md). Neon de desenvolvimento
em uso. As referências abaixo a autenticação e banco ainda não implementados são históricas.

09/11/2026. Proposta em discussão, com FastAPI e decisões de acesso/uso aprovadas abaixo; fundação do backend criada, sem rotas financeiras ou autenticação. Ver backend/README.md; migração ainda não aplicada por indisponibilidade do Docker local. O usuário pediu levantar requisitos e viabilidade antes de construir.

## Recomendação e alternativas

Manter React/TypeScript no frontend e FastAPI/Python no backend, com PostgreSQL, SQLAlchemy e Alembic. A experiência do responsável com o CineRAG favorece a entrega e a manutenção. Node.js com TypeScript também é viável: o ganho principal seria uma linguagem e ferramentas semelhantes nas duas partes, além de contratos compartilháveis. Não há medição que justifique escolher por desempenho neste projeto.

A integração ocorre por HTTP e um contrato de dados, normalmente JSON. FastAPI gera OpenAPI; é possível gerar um cliente TypeScript a partir dele. Compartilhar tipos não substitui validação em tempo de execução. A escolha de linguagem não determina qualidade profissional nem viabilidade comercial.

## Estrutura inicial sugerida

```text
backend/
  app/
    main.py
    config.py
    database.py
    dependencies.py
    routes/
      fechamentos.py
      despesas.py
      contas.py
      dashboard.py
    services/
    schemas/
    models/
  alembic/
  tests/
  pyproject.toml
  .env.example
```

Criar arquivos conforme o primeiro fluxo for implementado. `main` monta a aplicação; rotas tratam HTTP e dependências; schemas validam entrada e delimitam saída; services aplicam regras e coordenam transações; models descrevem tabelas e restrições. Começar sem camada de repositórios genéricos; extrair consultas quando houver complexidade real. A sessão do banco pertence à requisição; o serviço delimita a transação de cada operação de negócio, sem commits escondidos em funções auxiliares.

Monorepo é organização do código: frontend e backend continuam aplicações com dependências e processos próprios. Não precisamos de microserviços para estes quatro módulos.

## Primeiro contrato: fechamentos

Contrato detalhado e modelo de tabelas em [API-FECHAMENTOS.md](API-FECHAMENTOS.md), produzido em 09/11/2026 como desenho técnico, sem implementação. Esse documento especifica também versão para conflitos, exclusão lógica e unicidade de registros ativos.

Proposta de rotas: `POST /api/v1/fechamentos`, `GET /api/v1/fechamentos?inicio=...&fim=...`, `GET /api/v1/fechamentos/{id}`, `PATCH /api/v1/fechamentos/{id}` e `DELETE /api/v1/fechamentos/{id}`. Datas de negócio em `AAAA-MM-DD`; exibição brasileira fica na interface. Identificadores estáveis, ordenação e limites/paginação definidos no contrato.

Dinheiro, Pix e Cartão separados; total calculado no servidor. Nunca confiar no total enviado pelo cliente. Fechamento único por data dentro do estabelecimento; índice único parcial para registros ativos no banco, além da validação do serviço. Duplicação deve retornar conflito (409), permitindo ao frontend oferecer edição. Definir limites de valores, erros de validação, ausência (404) e autorização antes de conectar a interface.

Preferência inicial: valores em centavos inteiros no JSON e BIGINT no PostgreSQL, com CHECK não negativo e teto compatível com inteiros seguros do JavaScript. É uma representação exata adequada ao BRL com duas casas. Decimal/NUMERIC também é válido, desde que o contrato de serialização seja definido; não utilizar float para dinheiro. Não decidir essa convenção de modo diferente a cada módulo.

## Contas, pagamentos e despesas

Preservar a regra proposta no protótipo: conta em aberto não é despesa; pagamento aparece uma vez, pela data paga. Desfazer remove seu efeito nos totais e preserva despesas manuais. A conta paga exige reversão antes de editar/excluir, até eventual revisão da regra com a família.

No banco, definir pagamento como fonte única e projetar as despesas vinculadas na consulta, ou materializar vínculo único dentro de uma transação. Escolher uma estratégia antes da migração; não copiar dados entre tabelas em operações independentes. Repetir uma baixa e receber ações concorrentes de dois aparelhos não pode duplicar despesas. Testar rollback e concorrência no PostgreSQL. Correções financeiras devem preservar autoria/data e histórico. Exclusões lógicas com histórico foram aprovadas: retirar registros das consultas e totais operacionais, preservando registro, autor informado e momento da exclusão. Definir retenção e a regra para recadastrar fechamento de uma data excluída antes da migração.

## Qualidade mínima e evolução comercial

- Validar dados no servidor e proteger invariantes com NOT NULL, CHECK, UNIQUE e chaves estrangeiras no banco.
- Exigir sessão autenticada em cada operação/registro. A seleção de perfil ocorre dentro dessa sessão e não substitui autenticação. CORS não substitui autorização.
- Configuração por ambiente, segredos fora do Git e origens CORS explícitas na publicação.
- Migrações versionadas e revisadas; autogeração do Alembic produz candidatas, não dispensa revisão.
- Erros previsíveis para o cliente, detalhes internos em logs sem dados financeiros sensíveis ou credenciais.
- Testes de regras e integração com PostgreSQL; verificações automáticas de código e migrações.
- Backup com restauração testada e ambientes de demonstração/testes separados da operação.
- Instalação/configuração documentadas e verificáveis.

Reuso inicial: separar identidade visual/configuração das regras, manter contratos claros e implantação reproduzível. Não implementar assinaturas, multiempresa ou permissões genéricas apenas por hipótese comercial. Se a primeira entrega comercial exigir várias empresas no mesmo serviço, isolamento deve ser desenhado antes de armazenar os dados dessas empresas; adicionar `empresa_id` isoladamente não garante segurança.

## Referência CineRAG — leitura pontual, sem auditoria completa

Lidos README, main, database, models, rota/serviço de favoritos e ambiente Alembic na branch padrão. Há separação routes/services, injeção de sessão, chaves estrangeiras e unicidade de favoritos por usuário/filme; configuração Alembic usa Base.metadata. O banco remoto e as migrações aplicadas não foram inspecionados nem executados.

Melhorias para não reproduzir no Golfinho:

- `delete_fav` busca apenas pelo ID e a rota não passa o usuário para limitar a exclusão ao dono: verificar autorização sobre o registro no servidor.
- Rotas convertem exceções genéricas em 400 e incluem o texto interno: distinguir erros esperados de falhas internas.
- CORS permite qualquer origem: restringir conforme a implantação.
- `UserPreferences` usa `__tableargs__`, em vez de `__table_args__`; a restrição declarada dessa forma não é registrada como configuração da tabela pelo ORM. Não foi verificado se alguma migração a criou separadamente.
- Preferir nomes de recursos nas rotas; o método HTTP já expressa criar/listar/excluir.

## Contexto adicional informado pelo usuário

A primeira operação considera quatro sócios da mesma peixaria, com as mesmas permissões para consultar, cadastrar, editar e excluir. FastAPI foi confirmado. O responsável quer acesso simples pelo celular e considera publicar na Vercel; hospedagem final ainda a definir.

### Decisões aprovadas de acesso, exclusão e conectividade

- Primeiro acesso no navegador/aparelho exige autenticação; manter a sessão para evitar login repetitivo. “Autenticar o aparelho” é a experiência desejada de uma sessão autorizada persistente, não identificação automática por hardware. Mecanismo de entrada, expiração, encerramento/revogação e recuperação serão definidos antes da implementação. Não criar sessão permanente sem revogação.
- Dentro da sessão autenticada, apresentar “Quem está usando?” com os quatro nomes e ação visível para trocar perfil. Selecionar nome não exige senha individual nesta proposta; todos os perfis têm as mesmas permissões operacionais.
- A seleção informa autoria operacional, sem provar identidade individual. O servidor valida que o perfil pertence ao estabelecimento autorizado e registra separadamente sessão autorizada e perfil selecionado. Nunca aceitar acesso a outro estabelecimento por um ID enviado pelo cliente.
- Registrar criação, alterações, exclusões, pagamentos e reversões com momento atribuído pelo servidor e perfil selecionado. Detalhar conteúdo e retenção do histórico antes de uso real.
- Exclusões lógicas: remover da visão operacional e dos totais, preservar histórico. Restauração pelo usuário não foi solicitada nem definida.
- Primeira versão depende de internet. O usuário relata conexão geralmente estável. Em falha, avisar e preservar preenchimento enquanto a tela estiver aberta; não afirmar que salvou sem confirmação do servidor. Não implementar fila offline ou sincronização nesta etapa. Resolver reenvios sem duplicação no contrato da API.
- Site responsivo primeiro; aplicativo/PWA permanece possibilidade futura.


A ideia comercial é uma base adaptável por cliente, ainda exploratória. Recomenda-se avaliar um núcleo comum com configurações por instalação e banco isolado por cliente no início. Customizações específicas devem ter custo e manutenção definidos; evitar copiar o projeto inteiro e manter forks divergentes. Um serviço multiempresa com assinatura não é requisito atual.

## Requisitos em aberto

1. Definir mecanismo de autenticação inicial, duração/renovação da sessão, revogação e recuperação de acesso. Os quatro perfis e permissões operacionais iguais já foram aprovados.
2. Primeira entrega atende só a peixaria? Venda futura por instalação separada ou serviço multiempresa?
3. Detalhar mensagens/reenvios quando a rede falhar; operação offline e sincronização estão fora da primeira versão.
4. Contas aceitam pagamentos parciais, juros ou parcelas? Atualmente não.
5. Detalhar histórico de alterações, retenção e recadastro após exclusão lógica; exclusão preservando histórico já foi aprovada.
6. Fuso das datas operacionais, proibição de datas futuras por módulo e limites monetários.
7. Onde hospedar API e banco e quem responde por custo, backup e recuperação? Neon é preferência já registrada, não integração existente.
8. Dados locais seguem fictícios; não migrar automaticamente demonstrações para a base operacional.

## Ordem proposta

Conferir os ajustes de navegação do frontend; fechar requisitos de acesso e o contrato de Fechamentos; implementar um fluxo completo com migração, serviço, rota e testes; conectar o frontend; depois avançar para Despesas, Contas/Pagamentos e Dashboard. Autorização e recuperação dos dados são condições para uso real, não tarefas a deixar para depois da publicação operacional.

## Fontes consultadas

- [CineRAG API](https://github.com/Renanmrqs/cinerag-api)
- [FastAPI: aplicações com múltiplos arquivos](https://fastapi.tiangolo.com/tutorial/bigger-applications/)
- [FastAPI: funcionalidades e validação](https://fastapi.tiangolo.com/features/)
- [FastAPI: geração de cliente TypeScript](https://fastapi.tiangolo.com/advanced/generate-clients/)
- [FastAPI: CORS](https://fastapi.tiangolo.com/tutorial/cors/)
- [PostgreSQL: restrições](https://www.postgresql.org/docs/current/ddl-constraints.html)
- [SQLAlchemy: transações](https://docs.sqlalchemy.org/en/20/orm/session_transaction.html)
- [Alembic: revisão de migrações autogeradas](https://alembic.sqlalchemy.org/en/latest/autogenerate.html)
- [TypeScript: tipos são apagados na compilação](https://www.typescriptlang.org/docs/handbook/2/basic-types.html)
