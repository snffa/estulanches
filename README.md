# EstuLanches

Sistema de gestão de cardápio e pedidos de cantina escolar, desenvolvido para a SA de Implantação de Sistemas.

**Autor:** Pedro Leite | **Versão:** 1.0.0 | **Habilidades:** H13, H15, H4 e H7.

## Funcionalidades

- Cardápio com categorias, preços e disponibilidade; sacola e confirmação de pedidos.
- Acompanhamento por código individual, sem expor nome do aluno.
- Painel administrativo: criar/editar/ocultar produtos e atualizar status de pedidos.
- Persistência PostgreSQL, health checks e testes automatizados.

## Implantação com Docker (Windows / PowerShell)

Pré-requisito: Docker Desktop iniciado, com Docker Compose v2.

```powershell
Copy-Item .env.example .env
notepad .env
```

Substitua **as duas senhas** por valores fortes, diferentes e aleatórios (ADMIN_TOKEN com pelo menos 16 caracteres, sem espaços). Não envie o `.env` ao GitHub. Em Linux/macOS, use `cp .env.example .env` e um editor de texto.

```sh
docker compose config --quiet
docker compose up -d --build
docker compose ps
docker compose logs --tail=100 app db
```

Acesse http://localhost:8080. No menu Gestão, digite o valor de `ADMIN_TOKEN` configurado no `.env`.

Verifique se `app` e `db` aparecem como `healthy`, se a porta da aplicação é 8080 e se os logs indicam banco conectado e ausência de erros críticos. Caso a porta esteja ocupada, altere `APP_PORT` no `.env` e recrie a aplicação. A porta 5432 fica acessível apenas na rede interna do Compose.

```powershell
Invoke-RestMethod http://localhost:8080/api/health
```

Resultado esperado: `status: ok` e `database: connected`. O sistema inicializa tabelas e seis produtos de exemplo; alterações são mantidas no volume `postgres_data`.

## Testes

Para executar **unitários e integração com PostgreSQL isolado**, sem tocar nos dados de produção:

```sh
docker compose --profile test run --rm --build test
docker compose --profile test stop db-test
docker compose --profile test rm -f db-test
```

O serviço `db-test` usa armazenamento temporário; a suíte executa seis testes unitários e seis de integração. Saída esperada: 12 aprovados, zero falhas. Os testes cobrem validação, preços, estados, endpoints, autorização, persistência e gestão de cardápio.

**Alternativa local:** Node.js 22.13+ (sem Docker, sem dependências externas no modo SQLite):

```powershell
npm test
$env:DB_MODE="sqlite"
$env:ADMIN_TOKEN="uma-chave-local-de-demonstracao"
npm start
```

O arquivo `local.sqlite` é criado localmente e ignorado pelo Git. O modo SQLite é apenas para desenvolvimento; produção exige PostgreSQL. A execução local registrada em `docs/testes-locais.txt` não substitui o teste em Docker.

## Arquitetura e segurança

```
Navegador -> HTTP/JSON -> Node.js (porta 8080) -> PostgreSQL (porta interna 5432)
```

`src/domain.js`: regras de negócio; `src/app.js`: rotas, validação e autorização; `src/db.js`: acesso ao banco; `src/server.js`: inicialização; `public/`: interface responsiva. O Dockerfile cria a imagem Node, instala o driver `pg` e executa como usuário sem privilégios. O Compose orquestra serviços, volumes, rede e health checks.

A API usa consultas parametrizadas, validação de entrada, limite de corpo (16 KB), limite simples por IP (120 requisições/minuto por instância), cabeçalhos de segurança e credencial administrativa verificada no backend. Os preços são recalculados no servidor. A chave permanece na memória da página, não em cookies ou localStorage. Não há pagamento online. O código de acompanhamento é aleatório e retorna somente dados mínimos. O servidor não publica PostgreSQL na máquina host. A aplicação foi projetada para demonstração local; não exponha diretamente à internet.

## Escalabilidade conceitual: 1 milhão de usuários / 100 mil simultâneos

Para operação nacional, substituir o Compose local por orquestração de containers (ex.: Kubernetes), balanceador com HTTPS e autoscaling horizontal de APIs sem estado. Usar CDN para arquivos estáticos, Redis para cache do cardápio e rate limiting compartilhado, banco PostgreSQL gerenciado com réplicas de leitura, pool de conexões (PgBouncer), particionamento de pedidos por escola/região e índices adequados. Filas para processamento assíncrono, notificações e picos; monitoramento, backups e recuperação de desastre. Introduzir autenticação individual por escola, RBAC, auditoria, isolamento de dados e retenção conforme LGPD. O projeto atual tem uma única cantina e não suporta essa carga demonstradamente; dimensionamento depende de testes de carga (RPS, latência p95/p99, taxa de erro, uso do banco), não apenas do número de usuários simultâneos.

## Checklist e rollback

- [ ] Configurar `.env` e validar Compose.
- [ ] Construir e subir containers; registrar `docker compose ps` e logs.
- [ ] Validar `/api/health`, cardápio, pedido, painel e persistência após reiniciar.
- [ ] Rodar testes em PostgreSQL e guardar evidências.
- [ ] Atualizar data/hora, resultados e status na ficha RDM; gravar vídeo de 2 a 5 minutos.
- [ ] Publicar repositório e inserir link nos comentários da atividade.

Parar com `docker compose down` (preserva volume). Nunca use `down -v` se precisar conservar pedidos. Antes de mudança real, faça backup com `docker compose exec -T db pg_dump -U estulanches -d estulanches` e armazene a saída com segurança (ajuste usuário/banco conforme `.env`). Para rollback, pare a versão atual, volte ao commit/imagem anterior e recrie os serviços; se houver migração incompatível, restaure backup previamente validado. Esta primeira versão não possui release anterior.

## Entrega

- `Dockerfile`, `docker-compose.yml`, código e testes: raiz do repositório.
- `docs/RDM.pdf`: ficha de uma página, com campos editáveis para registrar a validação real.
- `docs/roteiro-video.md`: roteiro de aproximadamente 3min30s.
- `docs/testes-locais.txt`: resultado de execução real local (SQLite).

Publique a pasta no GitHub Desktop: **File > Add local repository** (ou crie um repositório a partir da pasta), faça o commit inicial e **Publish repository**. Não publique `.env` nem bancos locais. Coloque o vídeo como arquivo (se couber no limite do GitHub) ou link no README e cole o link do repositório nos comentários da atividade.
