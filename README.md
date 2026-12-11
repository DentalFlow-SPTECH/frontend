# Dental Flow — frontend da clínica

React + Vite + JavaScript/JSX, CSS Modules, axios e MVVM, integrado à API do Dental Flow. A identidade visual é a **direção A · Conversa**, aprovada em 28/10/2026, com a agenda em grade semanal pedida pelo grupo. O estudo, as propostas e a decisão estão em [`../documentos/1_SPC/c_design/dental_flow_ap_clinic_SPC_frontend_identity_study.md`](../documentos/1_SPC/c_design/dental_flow_ap_clinic_SPC_frontend_identity_study.md).

## Telas

| Área | Acesso inicial | O que faz |
| --- | --- | --- |
| Entrar | — | Login por `POST /auth/login` (JWT). Sem recuperação de senha na API: a tela orienta falar com o responsável. |
| Hoje | Todos | Consultas do dia, próximo paciente e confirmações pendentes para quem pode consultar a Agenda. Para quem tem Painel, a faixa **Para resolver** reúne o que pede ação (materiais, mapas, cobranças de convênio, retornos, falha de cópia), conforme as permissões da conta. A tela também serve de entrada para contas sem Agenda. |
| Agenda | Todos | Semana em grade no computador e lista em espaços estreitos ou com texto ampliado. Dia, 3 dias e mês. A API bloqueia horários passados e sobreposições e devolve o período em uma chamada. |
| Pacientes | Todos | Busca e filtros por coluna, cadastro e ficha com histórico de consultas, inativação e reativação. Pagamentos dos mapas do dia exigem permissão específica. |
| Clínica | Dentista | Dados da clínica e listas filtráveis de dentistas e procedimentos. Em Acessos da clínica, o Dentista cria, edita, desativa, reativa e ajusta permissões individuais. |
| Conta | Todos | Configurações no menu do perfil. Ajusta texto de 100% a 150% (para mais, orienta usar o zoom do navegador), seleciona Claro, Escuro ou Alto contraste, ativa o atalho do VLibras e abre a troca da própria senha. |
| Painel | Dentista | Atendimentos do mês em frase e três números comparados ao mês anterior, pacientes novos e que voltaram, equipe por dentista, mapa de calor de dia × horário e procedimentos mais feitos. Só mostra o que a API fornece. |
| Financeiro | Dentista | Extrato do mês (recebido, taxas de cartão, despesas e vales, saldo), tendência dos últimos seis meses com tabela, recebido por dentista e a linha de convênios para quem também pode consultar Convênios. |
| Convênios | Dentista | Fila mensal de cobranças de atendimentos em mapas fechados. Filtros por operadora e situação, registro de comprovantes, envio, retorno, recurso e recuperação com histórico por cobrança. |
| Mapa do dia | Dentista vinculado | Lançamento com as consultas do dia sugeridas, vales, despesas, descontos e produção. Fechamento após conferência. Lista mensal com filtros de data, pacientes, saldo e situação. |
| Estoque | Dentista | Materiais com entrada, saída e ajuste de saldo e equipamentos com custo por uso. Listas e histórico de movimentações com filtros por coluna. |
| Área do dentista | Dentista, proprietária e recepção | Agenda semanal com disponibilidade, jornada e bloqueios. A proprietária abre pelo cadastro de dentistas, o profissional acessa **Minha agenda** e a recepção seleciona um dentista na Agenda para consultar horários. Desempenho exige perfil Dentista e permissão do Painel. |
| Minhas clínicas | Proprietária | Cadastro de outra unidade e acesso de pessoas já cadastradas nas unidades administradas. Com duas unidades, o menu oferece troca de clínica e **Todas as clínicas** consolida Painel e Convênios. |
| Administração do sistema | Administrador do sistema | Saúde, tempo de resposta e erros; **Suporte** com a fila de pedidos de ajuda, resposta e encerramento; **Cópias de segurança** com agenda, ensaio de restauração semanal, histórico, download e restauração; auditoria e encerramento de sessões. Login técnico abre uma área própria. A aba aberta fica no endereço (`?aba=suporte`, `copias`, `auditoria`, `sessoes`). |
| Preciso de ajuda | Contas de clínica | No menu da conta. Abre um pedido para a equipe Dental Flow e mostra as respostas. Anexa sozinho o nome fixo da tela (tirado da rota, nunca do título, que pode ter o nome de um paciente), a versão, o navegador e o último erro da API (código, método e rota, sem parâmetros). Recusa texto com CPF. Uma resposta nova aparece como aviso no Início e no menu da conta. |

O perfil define as permissões iniciais da conta. Em **Clínica → Acessos da clínica → Permissões**, um dentista pode conceder ou retirar consulta, criação, edição e ações específicas em outra conta. O menu, os botões e as rotas usam as permissões efetivas retornadas pelo servidor. Alterar permissões encerra as sessões da conta afetada.

### Padrões de tela (revisão de 28/10/2026)

- **Navegação:** Início leva à tela Hoje e fica fixo na barra lateral do computador. No tema claro, a sidebar usa verde-petróleo. Atendimento e Gestão expandem independentemente. O controle no cabeçalho alterna entre ícones com rótulos e ícones. No celular, os destinos estão nas abas e no menu Mais, exibido quando há destinos de gestão. A Recepção consulta dentistas e procedimentos ao operar a Agenda.
- **Retorno em Acessos e Conta.** Acessos volta para Clínica quando a conta pode consultá-la, ou para Hoje. Configurações volta à tela de origem com os parâmetros do endereço. Ao abrir pelo endereço direto, o destino é Hoje nas contas da clínica e Administração do sistema nas contas técnicas. Na troca de senha, o cabeçalho e Cancelar voltam para Acessos ou Configurações conforme a origem. O endereço direto da senha leva de volta para Configurações.
- **Coluna centralizada:** formulários usam `FormPage` (820 px) ou `Page width="wide"` (1180 px, Agendar consulta e Mapa do dia). Cabeçalho e formulário ficam na mesma coluna, no centro da página.
- **Listas:** `ListHeader` mostra os nomes das colunas. Onde há filtros, o cabeçalho também tem botões para ordenar, buscar e selecionar valores. Filtros de colunas diferentes e a busca geral são combinados antes da paginação, que volta à primeira página ao aplicar. A seleção por coluna fica na memória da tela. Listas paginadas usam `Paginated` + `usePagination`, com a página em `?pagina=`.
- **Escolha em cadastro:** `Select` nativo só para listas fixas e curtas (unidade, pagamento, tipo). Procedimentos e dentistas usam `Combobox` (digitar parte do nome, setas + Enter); na agenda, os dentistas aparecem em chips até 6 e viram busca acima disso.
- **Cadastro durante o agendamento.** Salvar ou cancelar o cadastro de um paciente retorna ao agendamento com a data, o horário e o dentista escolhidos. Ao salvar, a ficha recém-cadastrada já fica selecionada na consulta.
- **Endereço:** `AddressFields` pede o CEP primeiro e separa rua, número e complemento; `src/component/address.js` junta tudo no campo único `address` da API e separa de volta na edição (texto fora do padrão fica inteiro na rua).
- **Avisos e confirmações.** Avisos aparecem no canto inferior direito no computador e abaixo do cabeçalho no celular. Fecham em 5 segundos ou 6,5 segundos quando há detalhes ou uma ação. A mesma consulta mantém um aviso com a ação mais recente. Sair de um formulário alterado pela navegação interna abre uma confirmação no sistema.

Orçamentos, Caixa, Relatórios e auditoria da demonstração anterior saíram do menu e do código porque ainda não têm API (o guia proíbe simular dados salvos). O código continua no histórico do Git.

## Arquitetura

- `src/data/api/http_client.js`: axios com `Authorization: Bearer` em todas as chamadas e `X-Requested-With` (exigido pela API nas rotas do cookie). Renova o token antes de vencer e, num 401, renova uma vez e repete a chamada; a renovação é única por vez, porque reutilizar o mesmo cookie derruba todas as sessões do usuário. Desembrulha `data` e normaliza erros em `{ code, status, message }`.
- `src/data/api/cep_api.js`: busca de endereço no ViaCEP com `fetch` próprio (`credentials: 'omit'`), separado do cliente da API para nunca enviar o token a terceiros. Só os 8 números do CEP saem do sistema; CEP inexistente ou falha deixam os campos para preencher à mão.
- `src/data/api/api.js`: rotas do guia. `src/data/session.js`: sessão com **JWT** (decisão de 05/12/2026). O token de acesso (15 min) fica só em memória e a senha não é guardada. O cookie `df_refresh` (HttpOnly, SameSite=Strict) renova o token; no `sessionStorage` fica só `{ user, lastActivity }`, para o F5 pedir um token novo. Fechar a aba encerra, 30 minutos sem uso também, e sair revoga o cookie na API. `src/data/lookups.js`: cache de dentistas, procedimentos e pacientes por clínica, porque a consulta retorna só IDs.
- `src/feature/<módulo>/{model,repository,view_model,view}`: Models puros, Repositories sobre a API, ViewModels como hooks e Views em JSX. O ESLint verifica essas fronteiras.
- `src/component/ui/`: componentes no padrão do shadcn/ui (código no projeto, `variant`/`size`, primitivos Radix), estilizados com CSS Modules e tokens da direção A em `src/style/tokens.css`. Ícones: `lucide-react`. Fonte: Figtree via `@fontsource`.
- A sessão autenticada fornece `clinicId` e as permissões efetivas. As telas tratam 401 com retorno a Entrar e mostram a página de acesso restrito em rotas protegidas.
- A seleção da clínica ativa permanece na memória da aba. A API valida o cabeçalho `X-Clinic-Id` em cada operação fora da clínica de origem e a interface recarrega dados ao trocar de unidade. A visão consolidada é de leitura e pede uma unidade ao entrar nas telas operacionais.
- `GET /auth/preferences` recupera as preferências ao entrar ou recarregar. `PUT /auth/preferences` grava as alterações da conta pelo token de acesso. Se o servidor rejeita uma alteração, a tela volta ao valor anterior e exibe o erro.
- PWA: `public/manifest.webmanifest` e `public/sw.js` permitem instalar o sistema como aplicativo (ícone na barra de endereço do Chrome e do Edge, ou "Adicionar à tela de início" no celular). O service worker só é registrado no build e guarda apenas a tela (`index.html`) e o código com hash de `/assets`. Nunca guarda respostas da API, dados de pacientes, a página do VLibras nem nada de outro domínio: sem internet, a tela abre e as telas mostram o erro de conexão. Os testes do Playwright bloqueiam service workers, exceto `test/e2e/pwa.spec.js`, que roda contra o build (`TEST_BASE_URL`).
- O atalho do VLibras abre `public/libras/index.html` em um quadro com `sandbox="allow-scripts"`. O quadro contém textos fixos de orientação para a área atual e carrega o widget ao ser aberto. A política de conteúdo do aplicativo mantém scripts externos fora da tela principal. [CSP do widget oficial](https://vlibras.gov.br/doc/widget/installation/content-security-policy.html)

## Executar localmente

Node.js 22.12 ou superior e a API do backend em `http://localhost:8080/dentalflow-api/v1`.

```powershell
npm ci
npm run dev
```

Abra `http://127.0.0.1:5178/`. O Vite repassa `/dentalflow-api` para `http://localhost:8080` (o backend não tem CORS); use `DENTAL_FLOW_API` para outro endereço. Em produção, sirva frontend e API na mesma origem ou defina `VITE_API_URL` com uma API que libere a origem, sempre em HTTPS.

Banco vazio: a API ainda não tem fluxo para o primeiro usuário `DENTISTA`. Depois de criá-lo direto no banco, `node test/seed/seed_api.mjs [baseUrl] [login] [senha]` cadastra pela própria API dentistas, procedimentos, pacientes, próximas consultas da semana, um acesso de recepção, estoque e um mapa do dia fictícios. Em seguida, `node test/seed/seed_history.mjs` acrescenta consultas da semana seguinte, mapas do dia do mês e movimentações de estoque. Os testes de integração usam agendamentos históricos do fixture SQL do backend. O frontend não tem dados fixos: tudo vem da API.

## Verificação

```powershell
npm run check          # lint, testes unitários e build
npm run build:pages
npm run test:e2e       # desktop 1440 px e celular 375 px, com API simulada
npm run coverage       # unitários + E2E com cobertura de todo o src/ (piso de 80% das linhas); relatório em coverage/index.html
npm run coverage:unit  # apenas unitários, modelos, repositórios e componentes sem navegador (piso de 50%); relatório em coverage/unitarios/index.html
$env:E2E_REAL_API = '1'; npx playwright test real_api.spec.js --project=desktop   # contra a API local
```

**Vídeo do fluxo principal.** `test/e2e/fluxo_principal.spec.js` cobre o fluxo principal (Recepção cadastra a paciente, agenda e confirma; a dentista inicia e conclui o atendimento) e roda na suíte normal em cerca de 10 s. Com `VIDEO_DEMO=1`, o mesmo teste anda em ritmo de apresentação, com legenda da persona e do passo, destaque no próximo clique e a logo no fim. `npm run video:fluxo [-- saida.mp4]` grava e converte para MP4 (cerca de 36 s, 1280 × 720) usando o Edge, porque o ffmpeg do Playwright só gera WebM. A versão entregue fica em `documentos/0_Context/c_delivery/video_fluxo_principal/`.

`test/e2e/support.spec.js` cobre o pedido de ajuda de ponta a ponta (CPF recusado, envio, resposta da equipe em outra aba, aviso no Início e réplica) e a agenda e o ensaio das cópias, com `test/e2e/fake_system.js` simulando a fila e o serviço de cópias. `test/e2e/phase7.spec.js` cobre os três fluxos da Fase 7 no desktop e no celular com API simulada. `test/e2e/phase7_real.spec.js` repete os fluxos contra uma stack descartável e usa `E2E_ADMIN_LOGIN` e `E2E_ADMIN_PASSWORD` no cenário administrativo. A matriz de UAT e as evidências estão em `documentos/1_SPC/d_quality/`.

Os testes E2E usam uma API falsa no navegador (`test/e2e/fake_api.js`) que segue o contrato do guia, com relógio fixo em 28/10/2026 09:40. `real_api.spec.js` só roda com `E2E_REAL_API=1` e cria registros novos a cada execução.

**Agenda e cadastro (11/12/2026).** `npm run check` e `npm run build:pages` passaram. No Edge, a suíte do build Pages registrou 136 aprovados, 24 pulados pela configuração e dois estouros de tempo no mesmo cenário de Suporte. O cenário de Suporte passou nas reexecuções isoladas com limite maior. Os cenários de horário passado e de retorno do cadastro passaram no desktop e no celular desde a verificação direcionada.

**Resultado da refatoração de usabilidade (28/10/2026, noite):** lint sem erros; 32 testes unitários; `npm run build` e `npm run build:pages` aprovados (pacote JavaScript de 658 kB, o aviso do Vite continua); `npm run test:e2e` com 60 aprovados, 12 ignorados por projeto/ambiente e nenhuma falha no servidor de desenvolvimento. Inclui o axe nas telas principais e `test/e2e/layout.spec.js`: centralização medida em 9 formulários, paginação com volta da ficha, CEP com ViaCEP simulado, combobox pelo teclado e balão do gráfico. `real_api.spec.js` com 2 aprovados contra a API local (desktop). Conferência visual com capturas contra a API local (dados do seed) e uma consulta real ao ViaCEP (01001-000). Os E2E na prévia do build Pages não foram rodados nesta revisão.

**Resultado anterior (28/10/2026):** lint sem erros; 26 testes unitários; `npm run build` e `npm run build:pages` aprovados; `npm run test:e2e` com 51 aprovados e 11 ignorados por projeto/ambiente (cenários exclusivos de desktop ou celular e os testes de API real), no servidor de desenvolvimento e na prévia do build para Pages (`TEST_BASE_URL=http://127.0.0.1:4178/frontend/`); `real_api.spec.js` com 2 aprovados contra a API local (MySQL 8.4 em Docker). Inclui axe nas telas principais, ausência de rolagem horizontal e reflow em 320 px. O pacote JavaScript tem 639 kB (o aviso do Vite acima de 500 kB continua). É evidência local com Edge/Playwright: não equivale a publicação nem a teste com pessoas, leitor de tela ou dispositivo físico.

## Marca

O sistema usa o símbolo verde do dente, sem quadrado, na barra de cima e na tela Entrar (`src/asset/brand/dental_flow_symbol.png`). O favicon e o ícone de atalho são o dente branco sobre verde (`public/favicon-32.png`, `apple-touch-icon.png` e `favicon-512.png`).

- `python -I scripts/brand/make_marks.py` extrai o dente do logotipo original (`src/asset/brand/dental_flow_logo.png`) com transparência. Gera as versões recoloridas, o símbolo e os favicons.
- `node scripts/brand/export_variants.mjs` monta, a partir de `scripts/brand/variants.html`, as demais versões em PNG transparente (ícones, logotipo horizontal e empilhado) e a prancha `scripts/brand/out/export/prancha_logotipo.png`.

## Limites conhecidos

- A lista de pacientes para retorno no Painel tem paginação na API. Os demais cadastros e o histórico de um paciente são paginados na tela.
- A troca de senha exige uma sessão ativa e a senha atual. A recuperação de senha continua orientada pelo responsável da clínica.
- A busca de CEP depende do ViaCEP (serviço público externo). Fora do ar ou sem internet, o formulário avisa e o endereço é digitado à mão.
- O endereço da clínica é um texto só na API; o formulário o separa por vírgulas ("Rua, número - complemento, bairro, Cidade/UF, CEP"). Endereços antigos em outro formato aparecem inteiros no campo Rua.
- Semana, três dias e visão mensal consultam `GET /appointment?from=&to=`. Hoje e os formulários usam a consulta por dia.
- O botão WhatsApp abre `wa.me` com o telefone do paciente e um texto pronto; não envia nada automaticamente.
- O workflow do GitHub Pages publica somente o frontend; sem `VITE_API_URL` apontando para uma API acessível, a versão publicada não funciona.

## Imagem Docker e integração contínua

O workflow `.github/workflows/docker.yml` roda `npm run check`, os dois relatórios de cobertura e o build Docker em pull requests para `main`, pushes na `main` e execuções manuais. O job `e2e-real` sobe MySQL, API da `main` do backend e este frontend pelo Compose da infra com `docker-compose.build.yml`. A publicação depende da aprovação dos dois jobs. O workflow manual de GitHub Pages continua independente.

Após essas verificações, somente execuções da `main` publicam `jorglcs/dentalflow-frontend:latest` e `jorglcs/dentalflow-frontend:sha-<commit completo>` para Linux AMD64 e ARM64. A publicação é serializada; execuções cujo commit já não é a ponta da `main` são ignoradas antes do envio. Configure os secrets `DOCKERHUB_USERNAME` e `DOCKERHUB_TOKEN` no GitHub, com acesso de escrita ao repositório público de imagens. Nunca inclua o token no código.

O Dockerfile compila com Node 24 e serve o resultado com nginx na porta 80. A imagem inclui `/healthz` para verificar o servidor e encaminha `/dentalflow-api/` para `backend:8080`, mantendo frontend e API na mesma origem. O DNS do backend é atualizado pelo nginx após recriações do container. A imagem não incorpora arquivos `.env` nem depende de configurações locais de desenvolvimento.

Depois da primeira publicação das duas aplicações, basta clonar `infra` e executar `docker compose up`; a interface fica em `http://localhost:5180`. Não é necessário clonar este repositório para executar o sistema. Para compilar a imagem localmente durante desenvolvimento: `docker build -t dentalflow-frontend:local .`. O proxy espera a rede Docker da infra com o serviço `backend`.

Para retornar a uma versão anterior, configure `FRONTEND_TAG=sha-<commit completo>` no `.env` opcional da infra e rode `docker compose up -d`. A tag precisa ter sido publicada; isso não modifica o banco. A primeira execução dos workflows e a validação da stack publicada devem ser registradas como evidências separadas da preparação dos arquivos.

Validação local desta entrega (12/11/2026): `npm ci`, `npm run check`, `npm run build:pages`, leitura do YAML e `git diff --check` aprovados. O test runner reportou seis arquivos unitários aprovados; os builds mantêm o aviso existente de pacote maior que 500 kB. A tentativa de E2E ficou impedida pela ausência do Microsoft Edge nesta máquina; o workflow instala esse navegador explicitamente. Docker não está instalado neste ambiente, portanto build da imagem, execução do nginx e publicação não foram verificados localmente.
