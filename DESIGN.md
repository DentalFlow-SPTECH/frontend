---
version: alpha
name: Dental Flow
description: A clínica como uma conversa. A agenda é lida como a lista de conversas que a recepção já usa o dia todo.
colors:
  primary: "#0D6E66"
  on-primary: "#FFFFFF"
  primary-soft: "#E1F0EC"
  surface: "#FFFFFF"
  on-surface: "#1B2529"
  background: "#F6F2EC"
  muted: "#5B676C"
  border: "#EAE3D9"
  border-control: "#85817A"
  focus: "#0D6E66"
  accent: "#E8613C"
  accent-text: "#B9472A"
  danger: "#B23B3B"
  on-danger: "#FFFFFF"
  warning: "#7A5000"
  success: "#1D7A45"
  info: "#2F5E9E"
  whatsapp: "#32D878"
  on-whatsapp: "#102A1A"
  sidebar: "#164742"
  on-sidebar: "#F5FBF8"
  chart-in: "#2E9D67"
  chart-out: "#E0603C"
typography:
  title:
    fontFamily: Figtree
    fontSize: 1.875rem
    fontWeight: 800
    lineHeight: 1.15
  body:
    fontFamily: Figtree
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: Figtree
    fontSize: 0.875rem
    fontWeight: 600
    lineHeight: 1.4
rounded:
  control: 14px
  surface: 20px
spacing:
  sm: 8px
  md: 16px
  lg: 24px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.control}"
    height: 46px
---

<!-- Documenta a identidade já aprovada; os valores vêm de src/style/tokens.css. Criado em 05/12/2026 (Fase 0). -->

## Overview

**Conceito:** a clínica como uma conversa. Consultas são lidas como a lista de conversas do celular: iniciais, nome, horário e situação.

**Direção aprovada:** "direção A · Conversa", aprovada pelo grupo em 28/10/2026, com a agenda em grade semanal exigida pelo grupo. Estudo em `../documentos/1_SPC/c_design/dental_flow_ap_clinic_SPC_frontend_identity_study.md`. Novo Painel aprovado em imagem pelo dono em 05/12/2026 (`design/propostas/painel/`). Em 09/12/2026 o dono aprovou a divisão em **Painel** (atendimentos, pacientes e equipe: frase de abertura, três números com explicação, mapa de calor da agenda e atendimentos por dentista) e **Financeiro** (extrato "entrou − despesas e vales − material − taxas = sobrou", últimos seis meses, faturamento por dentista, convênios e procedimentos). As tarefas (pendências e quem chamar de volta) ficam na faixa "Para resolver" do Início. Imagens em `../documentos/0_Context/c_delivery/previas_painel/`.

**Elemento-assinatura:** iniciais coloridas da pessoa (avatar redondo) e situação da consulta com cor, forma, ícone e texto.

**Voz:** direta e calorosa, tratando por "você". Botão: "Agendar". Vazio: "Nenhuma consulta hoje". Erro: "Não foi possível falar com o servidor. Verifique a conexão e tente de novo."

**Público:** dona dentista e recepção, com pouca familiaridade com sistemas (ver `PRODUTO.md`).

**Como expressa a marca:** fundo creme e verde de consultório no lugar do branco frio. Cantos arredondados e padrões de aplicativo de conversa.

**O que se repete:** barra lateral no computador e barra de abas no celular. O menu lateral tem Início fixo, grupos Atendimento e Gestão e modo em ícones. As telas usam avatares de iniciais, chips de filtro e situações com ícone e texto.

**O que varia por superfície:** a tela Entrar é um cartão branco central de até 600 px, com campos e botão de 60 px, sobre um fundo sálvia e areia com objetos à deriva (`--login-*` e `--drift-*` em `tokens.css`). O movimento é lento, sem trajeto repetido, e fica parado com menos movimento; some no celular e no alto contraste. O cursor começa no campo Usuário; as telas de trabalho usam o título e a ação principal no topo à direita (computador) ou o botão flutuante (celular).

## Colors

- `primary` `#0D6E66`: ação principal, aba ativa, foco e marca. Não usar em texto pequeno sobre `primary-soft` abaixo de 4,5:1.
- `background` `#F6F2EC` (creme) para o fundo da página e `surface` branco para cartões.
- `accent` `#E8613C` só em destaque pontual; em texto, `accent-text`.
- Situações da consulta têm cores próprias em `src/style/tokens.css` e sempre forma, ícone e texto juntos.
- Dinheiro em gráficos: `chart-in` verde para o que entrou, `chart-out` coral para o que saiu.
- A conta pode selecionar Claro, Escuro ou Alto contraste. Escuro usa superfícies neutras e verdes claros. Alto contraste usa superfícies pretas, texto branco e amarelo para ações. Os três temas usam os mesmos nomes semânticos de cores.
- No tema claro, a sidebar aprovada usa verde-petróleo `#164742`, controles `#20564E` e texto `#F5FBF8`. O item atual usa menta `#CBEDE2` com texto `#123D36`. No Escuro e no Alto contraste, a sidebar usa os tokens desses temas.
- O WhatsApp usa preenchimento `#32D878` com texto `#102A1A` e hover `#55E695`. Na lista, os pares texto/fundo são `#126034`/`#DDF5E6`, `#70F4A4`/`#244A36` e `#A4FFBB`/`#222C20` em Claro, Escuro e Alto contraste, respectivamente. No Alto contraste, o botão cheio usa `#A4FFBB`, com hover `#C4FFD3`.
- `border-control` usa `#85817A`. Texto de exemplo usa `muted` sobre campos, com rótulo visível e foco em `focus`.

## Typography

Figtree, de 400 a 800. Títulos de tela com 1.875rem e peso 800; corpo com 1rem; rótulos com 0.875rem a 1rem e peso 600. Números com `tabular-nums`.

## Layout

Área útil de até 1480px, com 32px de margem lateral no computador e 16px no celular (`--page-x`). Formulários centralizados. A Agenda semanal usa grade quando o espaço comporta os cartões e lista quando a área útil fica abaixo de 48 rem. O Painel e o Financeiro usam duas colunas no computador e uma no celular. Em janelas de até 480px de altura, as barras principais acompanham a rolagem.

## Elevation & Depth

Camadas por tom: cartão branco sobre o creme, com `--shadow-sm` sutil. Sombra forte só em sobreposições (diálogo, folha, balão).

## Shapes

Raios de 10, 14, 20 e 24px e pílula de 999px para chips, situações e botões de ícone redondos. Cartões com 20px.

## Components

Componentes em `src/component/ui/`. Botões, chips e controles de período têm no mínimo 44 px de altura. Contraste de foco usa contorno com afastamento. Tipografia em rem.

Nos cabeçalhos de listas com filtro por coluna, o funil abre a ordenação e a seleção de valores. No celular, esses controles aparecem acima dos registros em uma faixa que quebra linha.

As confirmações de descarte abrem com foco em Continuar editando. Avisos breves usam as cores semânticas de sucesso, erro e informação e desaparecem em 5 ou 6,5 segundos. O aviso fica no canto superior direito em desktop e abaixo do cabeçalho em celular, para não cobrir as ações do rodapé dos painéis. A Agenda atualiza o aviso da mesma consulta quando a situação muda novamente.

Abas de seção (Administração do sistema) mostram contagem em pílula vermelha só quando há algo esperando ação, com o texto completo para leitor de tela ("3 pedidos esperando resposta"); no celular a faixa rola de lado. Cartões de estado usam a borda e o fundo de aviso quando pedem ação (por exemplo, cópia fora do servidor não configurada) e, na tabela de histórico, resultado verde ou vermelho sempre com o motivo escrito. Painéis laterais e folhas de baixo fecham por um botão em pílula com ícone e a palavra **Fechar**, nunca só o ×: quem usa comando de voz fala o que vê. Com texto ampliado, o botão desce para a linha abaixo do título. Linhas de ações lado a lado (WhatsApp, Ligar e Ficha da consulta) dividem a largura igualmente e quebram linha quando falta espaço, com o último botão ocupando a largura toda; nunca cortam um botão fora da tela. O painel **Preciso de ajuda** abre do menu da conta no lado direito (folha de baixo no celular), lista o que será anexado sozinho e traz o aviso de não escrever dados de pacientes antes do botão de envio.

## Do's and Don'ts

- Usamos Figtree porque é a fonte aprovada na direção A em 28/10/2026, legível em tamanhos pequenos e com números largos para valores.
- Do: situação sempre com ícone e texto; cor nunca sozinha.
- Do: busca com sugestões para dados que crescem (pacientes, procedimentos), não lista suspensa.
- Don't: marca dentro de quadrado colorido.
- Don't: barra lateral escura e quatro cartões iguais no Painel.
- Don't: tema escuro por inversão.
