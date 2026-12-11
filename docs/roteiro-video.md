# Roteiro de apresentação — Pedro Leite

**Duração estimada: 3min40s.** Grave sua própria narração e a tela. Execute os comandos antes ou durante o vídeo; não afirme que a implantação passou se ela ainda não foi validada.

### 0:00–0:25 | Autor e objetivo
**Tela:** cardápio do EstuLanches.
“Meu nome é Pedro Leite e este é o EstuLanches, um sistema de gestão de cantina escolar. Ele organiza o cardápio, permite fazer pedidos e acompanhar a retirada, reduzindo filas e melhorando o controle da cantina.”

### 0:25–1:05 | Arquitetura e Docker
**Tela:** Dockerfile, docker-compose.yml e terminal.
“O frontend utiliza HTML, CSS e JavaScript. O backend utiliza Node.js e uma API HTTP. O banco de produção é PostgreSQL. O Dockerfile define a imagem Node, instala o driver do banco, copia o código e inicia a aplicação como usuário sem privilégios. O Compose cria o serviço da aplicação, o banco, a rede e o volume persistente. A aplicação publica a porta 8080, enquanto o banco fica na rede interna. Os health checks verificam se os serviços estão disponíveis.”
**Comandos:** `docker compose ps` e `docker compose logs --tail=100 app db`. Mostre a saída real.

### 1:05–1:40 | Testes e código
**Tela:** `src/domain.js`, `src/app.js` e terminal.
“Os testes unitários verificam validações, cálculo de preços e transições de status. Os testes de integração exercitam a API e o banco, incluindo criação e acompanhamento de pedidos e autorização administrativa. O preço é calculado no servidor, evitando que o cliente altere o total.”
**Comando:** `docker compose --profile test run --rm --build test`. Mostre o resultado real e mencione o banco usado.

### 1:40–2:25 | Demonstração
**Tela:** navegador em `localhost:8080`.
“Na página inicial, posso filtrar os produtos, escolher quantidades e confirmar o pedido. O sistema gera um código de acompanhamento. Na área de gestão, protegida por uma chave administrativa, posso alterar o status para em preparo, pronto e entregue. Também posso cadastrar produtos e editar seus preços e disponibilidade.”
**Ação:** faça um pedido, entre na gestão sem mostrar a chave, altere o status e retorne ao acompanhamento.

### 2:25–2:55 | Segurança e RDM
**Tela:** `src/app.js`, Compose e `docs/RDM.pdf`.
“As consultas usam parâmetros para evitar injeção de SQL. A API valida entradas, limita requisições e protege rotas administrativas. O banco não tem porta pública e as credenciais ficam fora do repositório. A ficha RDM registra a versão, os parâmetros, os testes e o status da implantação.”
**Ação:** abra a ficha preenchida com evidências reais.

### 2:55–3:40 | Escalabilidade e encerramento
**Tela:** README, seção de escalabilidade.
“Para um milhão de usuários, incluindo cem mil simultâneos, seria necessário distribuir a aplicação entre várias instâncias usando balanceamento de carga e escalabilidade automática. Arquivos estáticos poderiam ficar em uma CDN e o cardápio em cache Redis. O PostgreSQL teria pool de conexões, réplicas e particionamento por escola ou região. Filas ajudariam a absorver picos de pedidos. Também seriam necessários HTTPS, autenticação individual, monitoramento, backups e testes de carga. Essa arquitetura é conceitual: a versão atual é uma demonstração de uma cantina e não foi testada nessa escala. Obrigado.”
