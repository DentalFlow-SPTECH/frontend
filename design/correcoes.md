# Correções deste projeto

Toda reprovação do dono entra aqui **antes** de corrigir a tela. Leia este arquivo antes de criar ou alterar qualquer tela: ele prevalece sobre `DESIGN.md`.

Uma linha por correção:

`- AAAA-MM-DD | tela | o que foi reprovado, nas palavras da pessoa | regra geral | onde mais foi corrigido`

A escolha entre propostas também entra, porque vira calibração do gosto:

`- AAAA-MM-DD | escolha | o que foi escolhido e o que a escolha cega apontou | sinal, ainda não regra | nenhum`

<!-- kit-frontend:correcoes -->

- 2026-12-08 | escolha | “Aprovar as duas fases” | manter as prévias de acessos, senha, ficha, conflito na agenda e controles de acessibilidade como base da entrega | interface das fases 4 e 5
- 2026-12-08 | Agenda e Estoque | verificador encontrou cartões cortados e rolagem horizontal ao aumentar a fonte para 200% | usar lista quando a grade não comportar os textos e dimensionar colunas de situação em rem | Agenda, Estoque e navegação
- 2026-12-08 | Painel | verificador apontou nomes acessíveis das regiões de tabela diferentes dos títulos visíveis | nomear cada região pelo título da seção | evolução, dentistas e procedimentos
- 2026-12-08 | escolha | “eu aprovo adicione isso ao plano de trabalho” | Início fixo, grupos Atendimento e Gestão recolhíveis, barra em ícones e configurações no perfil | navegação e conta
- 2026-12-08 | escolha | “verde esta bem melhor vamos seguir com ele” | usar a sidebar verde-petróleo apresentada na Agenda do tema claro | barra lateral expandida e recolhida
- 2026-12-08 | navegação | “uma pessoa que não tem acesso a tal recurso não deveria nem ver ele” | ocultar destinos e grupos vazios com base nas permissões individuais | sidebar e abas móveis
- 2026-12-08 | listas | “gostei dos filtros” | usar filtro e ordenação no cabeçalho da coluna, antes da paginação | Estoque, Pacientes, Acessos da clínica, catálogos, movimentações e Mapa do dia
- 2026-12-08 | formulários e Agenda | “não quero esse alert padrão” e “as notificações não some sozinhas” | usar confirmação no sistema, prazo por aviso e uma mensagem por consulta | avisos e formulários
- 2026-12-08 | WhatsApp | “deixar um verde mais vivo” | usar pares próprios para o botão e o atalho do WhatsApp, legíveis em todos os temas | Agenda, lista e ficha de pacientes e Painel
- 2026-12-08 | Painel | “esse painel achei ele meio fraco ainda” e “gostei” após a prévia | mostrar comprovantes pendentes, glosas tratáveis e perdas confirmadas antes da evolução mensal, com atalho para cada cobrança prioritária | Painel e Convênios
- 2026-12-08 | Painel e Convênios | a fila saiu da largura em 320 px e os marcadores ultrapassaram a coluna com texto em 200% | permitir quebra nos rótulos de situação e nas comparações do Painel, com altura livre para as linhas adicionais | lista, ficha e indicadores
- 2026-12-09 | Agenda, Convênios e menu Mais | ao fechar os painéis com Esc, o foco se perdia | restaurar o foco ao controle que abriu o painel, preservar a interação externa e mover o foco ao título quando a tela muda | componente compartilhado e navegação por teclado
- 2026-12-09 | Entrar | “o formulário está pequeno e muito à direita” | formulário em cartão central, com campos e botão de 60 px | tela Entrar
- 2026-12-09 | Entrar | “os elementos atrás chamam muita atenção [...] parece que estão seguindo um roteiro” | fundo decorativo em tons claros, movimento lento e sem trajeto repetido, nunca disputando atenção com a tarefa | tela Entrar
- 2026-12-09 | avisos | “mude as notificações para o topo direito, pois tem funções que ela atrapalha na hora que aparece” | avisos no canto superior direito, deslizando para a direita para fechar, sem cobrir as ações do rodapé dos painéis | todas as telas (componente compartilhado)
- 2026-12-09 | Painel | “esse painel está com muita informação e está ruim de entender [...] a dona não é uma pessoa técnica” | separar Painel (atendimento, pacientes e equipe) e Financeiro (entrou, saiu e sobrou), com frase-resposta no topo, até 3 números com uma linha de explicação e gráficos com rótulo direto | Painel e nova tela Financeiro
- 2026-12-09 | Painel | “esse o que resolver faz sentido estar no painel? [...] ou faz mais sentido estar no início” | tarefa não fica em painel de indicadores: pendências e a lista de quem chamar de volta vão para o Início; o painel mostra só o número | Início, Painel e Financeiro
- 2026-12-09 | Financeiro | “eu não gosto desses gráficos de uma linha só” | não usar barra empilhada única para partes de um total; usar uma linha por parte (extrato: entrou, menos cada saída, igual a sobrou) | Financeiro
- 2026-12-09 | Painel | “não adicione nada no painel que o sistema hoje não tem suporte” | painel só mostra dado que a API já entrega para a clínica toda; o que exige rota nova fica fora até ser pedido | Painel e Financeiro
- 2026-12-09 | escolha | “Opção A, aprovo” entre extrato, cascata e rosca para “Para onde foi o dinheiro” | sinal: para a dona, o formato de extrato bancário vence gráfico | Financeiro
