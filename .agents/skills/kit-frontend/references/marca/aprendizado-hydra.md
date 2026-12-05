<!-- prompt-unico:inicio -->
# Aprendizado com o Hydra

Estudo local de 18/11/2026 baseado em correções do dono, código e capturas fictícias. Interpretações são do agente. Leitor de tela e teste com pessoas ficaram pendentes.

Conversa, mapa e revisão deram expressão ao trabalho. Reaproveite detalhe contextual, seleção preservada, prévia de anexo e destino explícito da aplicação. Faixas redundantes, excesso de acento, rolagem indevida, legendas sobrepostas e erros imprecisos exigiram correção.

Preto, laranja, fonte e retirada de atalhos foram decisões desse produto. Transfira o raciocínio conforme o público. Registre origem, contexto, decisão e resultado. Diferencie fala do dono, observação e hipótese.
<!-- prompt-unico:fim -->

## Estudo detalhado

Estudo local de 18/11/2026. Baseado nas correções do dono de 14 a 17/11, no pedido e nos testes desta conversa e nas capturas de Conversa, Área de trabalho e Alterações de 18/11. As capturas usam dados fictícios. A interpretação visual é do agente. As soluções implementadas têm evidência funcional e automatizada, com avaliação por leitor de tela e teste com pessoas ainda pendentes.

## O que foi pedido e observado

| Evidência | Leitura para este produto | O que ensinar ao kit |
| --- | --- | --- |
| “a atual ja me agrada bastante” e prioridade para “melhorar a ux”, 14/11 | A base visual já tinha valor para o dono | Em refatoração, identificar o que conservar antes de propor mudanças |
| “mais ousado, marcante e que chame mais atenção”, 14/11, seguido da manutenção da base | Havia espaço para expressão no modo de trabalhar | Criar identidade também pela composição e pelos objetos do domínio |
| “sistema apertado”, “tudo ... muito grande”, 15/11 | A casca consumia a área destinada ao trabalho | Medir área útil e reduzir repetição antes de diminuir fonte e controles |
| “exagerou no laranja, o principal é preto ainda”, 15/11 | A expansão do acento desviou da direção aprovada | Registrar a proporção e o papel de marca, neutros, ação e estados |
| “tire essas opções rápidas”, 15/11 | Os atalhos sugeridos competiam com o pedido livre | Usar o modo de início que serve ao público e à tarefa |
| Pedido de prévia de imagem e botão Novo pedido sem faixa própria, nesta conversa | Feedback de anexo e espaço de canvas eram parte da usabilidade | Dar retorno perto da ação e agrupar controles que pertencem ao mesmo contexto |
| “a tela de alterações eta muito complicada e eu não entendo para que ela funciona”, nesta conversa | A revisão começava pela estrutura técnica da execução | Começar pelo projeto, arquivo, mudança e efeito da aplicação |

As frases datadas estão registradas em `design/correcoes.md` do Hydra. São decisões desse produto. O tema, a fonte, a proporção de cor e a retirada de atalhos dependem do público e do brief de cada novo projeto.

## Partes que vale reaproveitar

**Três vistas do mesmo trabalho.** Conversa para pedir e ler, mapa para entender relações e revisão para decidir o que aplicar. A seleção e a navegação conectam essas vistas. Outros produtos podem encontrar composições próprias em seu objeto principal, como entrega, atendimento ou documento.

**Detalhes no contexto.** O card dá estado e resumo. O inspetor abre a informação extensa do item selecionado. A barra reúne seleção de pedido e ação de criar. Essa distribuição permite uma visão compacta com acesso ao detalhe.

**Marca por proporção.** No Hydra, preto e cinza ocupam superfícies de leitura. O laranja aparece em ação, foco e seleção. Fonte, alinhamento e borda mantêm continuidade entre as três vistas. Esse equilíbrio preserva a direção escolhida mesmo quando o conteúdo muda.

**Compositor próximo do trabalho.** Campo de mensagem, anexo com miniatura e configuração ficam ao alcance durante a conversa. A atividade técnica é recolhível. O texto da resposta tem hierarquia e largura de leitura.

**Destino explícito na revisão.** A pessoa escolhe um arquivo, vê a diferença e encontra a ação com o nome do projeto de destino. Conclusão e conflito têm retorno no mesmo fluxo.

## Partes negativas e o que fazer a partir delas

| Problema demonstrado | Decisão aproveitável | Como conferir em outro produto |
| --- | --- | --- |
| Faixa exclusiva para um botão e repetição de cabeçalhos | Agrupar ação e contexto na barra pertinente | Conferir área restante para conteúdo em janela baixa e painéis abertos |
| Histórico longo podia rolar contêineres ancestrais e deixar espaço vazio | Definir qual região controla a rolagem e quando seguir novas mensagens | Ler acima do fim, receber conteúdo, voltar ao fim e trocar de vista |
| Rótulos de conexões podiam colidir com cards | Posicionar por geometria e oferecer alternativa em lista | Mover e ampliar cards, usar títulos longos, teclado e texto ampliado |
| Upload precisava de prévia e um 404 era traduzido como ausência do backend | Mostrar arquivo, estado e erro da operação correspondente | Anexar, remover pelo teclado, reenviar, continuar e reabrir o histórico |
| Combo podia ser confundido com modelo executado | Distinguir configuração, execução observada e informação ausente | Simular ausência de metadados e conferir a origem mostrada nos detalhes |
| Botão de aplicar teve contraste insuficiente por sobrescrita CSS | Medir o estilo computado no contexto real | Conferir o controle no estado e no componente onde será usado |
| Um controle de detalhes ficou abaixo do alvo mínimo na escala compacta | Manter piso de interação independente da escala visual | Conferir alvo com densidade compacta, zoom e dispositivo de toque |
| Combo verificado foi bloqueado pelo seletor ao ver um fallback sem cota | Dar mensagens específicas para a etapa e a causa observadas | Exercitar indisponibilidade parcial, erro de seleção e recuperação |

Esses achados ensinam a testar as condições que mudam o uso. Uma tela com captura limpa ainda precisa da jornada. Estado “verificado”, progresso, modelo e sucesso precisam corresponder à evidência disponível.

## Ideias para explorar em outros produtos

Estas são hipóteses criativas derivadas do caso, a validar no brief.

- Num portal de equipe, organizar a entrada por tarefas como iniciar repositório, revisar mudança e preparar entrega. Um artigo pode manter um exemplo copiável ao lado da regra.
- Numa oficina, explorar a ordem de serviço como unidade visual, com etapa atual e próximo serviço. Uma visão por box pode ajudar a distribuir o trabalho quando a operação tiver essa necessidade.
- Numa biblioteca de materiais, explorar amostra grande e detalhe contextual. Uma comparação pode alinhar textura, dimensão e aplicação.
- Num acompanhamento de entrega, explorar marcos no tempo e o objeto entregue. Usar mapa quando a localização ajudar a decidir.

Use [composicao.md](composicao.md) para desenvolver direções. Preserve os sinais de marca e as convenções já reconhecidas pelo público. Registre o que veio de observação, de fala do dono ou de hipótese.

## Fontes da análise

O registro de correções e a direção visual estão nos [arquivos do Hydra em dd2f1d8](https://github.com/gustavomot4/hydra-orch/tree/dd2f1d80c11ec51354c75a15c39537c1568afff1), em `design/correcoes.md` e `DESIGN.md`. A implementação de referência está em `frontend/src/feature/chat/ConversationPage.tsx`, `ConversationChanges.tsx` e `frontend/src/feature/canvas/AgentCanvas.tsx`. Os testes de jornada estão em `frontend/tests/e2e/m5_acceptance.spec.ts` e `coordination_evidence.spec.ts`. A correção de seleção está descrita em `doc/a_context/plano_conversa_coordenacao.md`. As capturas inspecionadas ficam na pasta local ignorada `ws/b_output/conversa-coordenacao/`, com a captura do mapa em `ws/b_output/coordination-ui/kit/agentes/desktop.png`.
