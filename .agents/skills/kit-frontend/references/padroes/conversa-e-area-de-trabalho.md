<!-- prompt-unico:inicio -->
# Conversa, área de trabalho e revisão

Observações do Hydra, novembro de 2026. Use em chat, editor, canvas e revisão. Agrupe contexto e ação. Preserve seleção e rascunho entre vistas. No celular, detalhe pode virar etapa com retorno.

Compositor, anexo e configuração ficam próximos. Mostre prévia, estado e remoção por teclado. Defina qual região rola. Siga mensagens no fim e preserve a posição ao ler acima. Mantenha controles alcançáveis em janela baixa.

Mapa pede dimensões reais dos cards, legendas sem colisão, enquadramento e lista com teclado. Revisão mostra objeto, mudança, destino e resultado. Use metadados observados. Teste streaming, anexos, texto ampliado, densidade compacta, erro e aplicação na jornada.
<!-- prompt-unico:fim -->

## Aplicação por região

**Quando usar.** Chats, editores, mesas com vários painéis, mapas de relações e revisão de mudanças. Padrões derivados da implementação e dos problemas observados no Hydra em novembro de 2026. A origem e os limites estão em [aprendizado-hydra.md](../marca/aprendizado-hydra.md).

## Dar um papel a cada região

Identifique o trabalho selecionado, a área principal e o detalhe contextual. Uma barra pode reunir seletor de trabalho, ação de criar e modo de visualização. Use um inspetor quando a seleção tiver conteúdo extenso. Em janela estreita, transforme esse detalhe em uma vista com retorno ao item de origem.

Abrir e fechar painéis, trocar de modo e voltar de uma revisão devem preservar seleção e rascunho quando fizer parte da tarefa. Controles de ocultar e redimensionar precisam de nomes acessíveis e alternativa ao arrasto. Uma preferência de densidade conserva o piso de tamanho do texto e dos alvos.

## Conversa e anexos

- Dê uma largura de leitura às respostas e uma hierarquia reconhecível a títulos, listas, tabelas e código. Mensagens do usuário podem ocupar uma superfície compacta.
- Mantenha campo, anexo e configuração próximos. Atividade extensa pode abrir sob demanda, com estado resumido visível.
- Mostre miniatura, nome e estado do anexo. Remoção e nova tentativa funcionam por teclado, com retorno de foco previsível e liberação das prévias ao remover.
- Preserve o rascunho quando upload ou envio falhar. A mensagem identifica a etapa que falhou e a ação disponível.
- Informe modelo, responsável e origem conforme os metadados observados. Configuração solicitada e resultado executado podem precisar de campos próprios.

## Rolagem em um espaço de trabalho

Escolha a região responsável pela rolagem. Num chat dentro de uma janela de trabalho, o histórico pode rolar enquanto o compositor permanece acessível. Evite que uma chamada de foco ou rolagem mova a casca inteira. Em altura compacta, permita o fluxo necessário para alcançar os controles.

Siga conteúdo novo enquanto a pessoa estiver no fim. Ao ler mensagens anteriores, mantenha a posição e ofereça retorno ao conteúdo recente. Teste crescimento por streaming, abertura de detalhes e imagens que terminam de carregar.

Isso contextualiza G09 do perfil. Uma mesa com regiões coordenadas precisa de limites de rolagem claros, foco visível e passagem por teclado entre regiões. Num formulário ou numa página de leitura, o fluxo da página costuma ser suficiente.

## Mapa e lista

Use um mapa quando posição e conexões ajudarem a compreender o trabalho. Cada relação precisa de significado e cada estado de texto e sinal além da cor. Ofereça lista com a mesma seleção e acesso ao detalhe.

Calcule conexões com a dimensão efetiva dos cards. Títulos longos, quebra de linha e texto ampliado mudam essa dimensão. Posicione legendas evitando cards e outras legendas. Quando o espaço faltar, preserve a relação no detalhe e na leitura alternativa.

Arrastar pelo card exige distinguir clique de deslocamento. Ofereça enquadramento, zoom e movimento por teclado, sem capturar atalhos enquanto a pessoa escreve.

## Revisão de mudança

Comece pelo objeto, pelo que mudou e pelo destino da aplicação. Lista de arquivos ou itens e comparação próxima permitem decidir. Mostre o item selecionado, a operação e o retorno de aplicar. Conflito precisa identificar os itens e as consequências de cada ação disponível.

No celular, a lista pode abrir a comparação como etapa seguinte. Código pode ter rolagem horizontal própria, com a página e os controles dentro da largura disponível. A revisão técnica extensa pode ficar em um acesso avançado contextual.

## Cenários a verificar

Além da [jornada principal](../qualidade/jornadas.md), selecione os cenários pertinentes à mudança.

| Condição | Evidência de uso |
| --- | --- |
| Histórico extenso recebendo conteúdo | Posição de leitura preservada e retorno ao fim utilizável |
| Imagem anexada e removida pelo teclado | Miniatura correta, foco previsível e rascunho preservado |
| Janela baixa, texto a 200% e densidade compacta | Conteúdo e controles alcançáveis, sem corte da ação |
| Painéis abertos e fechados | Seleção preservada e espaço principal utilizável |
| Cards com títulos longos e estados diferentes | Relações legíveis e detalhe acessível pela lista |
| Revisão por item seguida de aplicação | Destino visível, resultado persistido e confirmação coerente |
| Falta de metadado, falha de envio ou indisponibilidade parcial | Mensagem correspondente à etapa observada e caminho de recuperação |

Capture a tela com título, tamanho e estado. Anote a ação exercitada e os limites da verificação. Os resultados automatizados e a inspeção visual têm papéis complementares.
