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
  border-control: "#CFC6B9"
  focus: "#0D6E66"
  accent: "#E8613C"
  accent-text: "#B9472A"
  danger: "#B23B3B"
  on-danger: "#FFFFFF"
  warning: "#7A5000"
  success: "#1D7A45"
  info: "#2F5E9E"
  whatsapp: "#187A43"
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

**Direção aprovada:** "direção A · Conversa", aprovada pelo grupo em 28/10/2026, com a agenda em grade semanal exigida pelo grupo. Estudo em `../documentos/1_SPC/c_design/dental_flow_ap_clinic_SPC_frontend_identity_study.md`. Novo Painel aprovado em imagem pelo dono em 05/12/2026 (`design/propostas/painel/`).

**Elemento-assinatura:** iniciais coloridas da pessoa (avatar redondo) e situação da consulta com cor, forma, ícone e texto.

**Voz:** direta e calorosa, tratando por "você". Botão: "Agendar". Vazio: "Nenhuma consulta hoje". Erro: "Não foi possível falar com o servidor. Verifique a conexão e tente de novo."

**Público:** dona dentista e recepção, com pouca familiaridade com sistemas (ver `PRODUTO.md`).

**Como expressa a marca:** fundo creme e verde de consultório no lugar do branco frio. Cantos arredondados e padrões de aplicativo de conversa.

**O que se repete:** casca com barra superior (computador) e barra de abas (celular); avatar de iniciais; chips de filtro; cartões brancos sobre o creme; situação com ícone e texto.

**O que varia por superfície:** a tela Entrar tem a marca em destaque; as telas de trabalho usam o título e a ação principal no topo à direita (computador) ou o botão flutuante (celular).

## Colors

- `primary` `#0D6E66`: ação principal, aba ativa, foco e marca. Não usar em texto pequeno sobre `primary-soft` abaixo de 4,5:1.
- `background` `#F6F2EC` (creme) para o fundo da página e `surface` branco para cartões.
- `accent` `#E8613C` só em destaque pontual; em texto, `accent-text`.
- Situações da consulta têm cores próprias em `src/style/tokens.css` e sempre forma, ícone e texto juntos.
- Dinheiro em gráficos: `chart-in` verde para o que entrou, `chart-out` coral para o que saiu.
- Pendência conhecida (SDD): `border-control` sobre o cartão fica abaixo de 3:1, e o texto de exemplo `#8A9397` fica abaixo de 4,5:1.

## Typography

Figtree, de 400 a 800. Títulos de tela com 1.875rem e peso 800; corpo com 1rem; rótulos com 0.875rem a 1rem e peso 600. Números com `tabular-nums`.

## Layout

Área útil de até 1480px, com 32px de margem lateral no computador e 16px no celular (`--page-x`). Formulários centralizados na largura de formulário. Hoje e Agenda usam lista e detalhe em coluna lateral no computador e folha inferior no celular. A Agenda é uma grade semanal a partir de 900px; abaixo disso, mostra o dia. O Painel usa duas colunas no computador (conteúdo e coluna de 440px) e uma no celular.

## Elevation & Depth

Camadas por tom: cartão branco sobre o creme, com `--shadow-sm` sutil. Sombra forte só em sobreposições (diálogo, folha, balão).

## Shapes

Raios de 10, 14, 20 e 24px e pílula de 999px para chips, situações e botões de ícone redondos. Cartões com 20px.

## Components

Componentes em `src/component/ui/`: Button (sm 38px, md 46px, lg 54px), IconButton (44px), Chips, Card, Stat, Alert, Avatar, Combobox, Field, Pagination, Toast, Dialog e Sheet. Pendência conhecida: Button `sm` e Chips abaixo de 44px.

## Do's and Don'ts

- Usamos Figtree porque é a fonte aprovada na direção A em 28/10/2026, legível em tamanhos pequenos e com números largos para valores.
- Do: situação sempre com ícone e texto; cor nunca sozinha.
- Do: busca com sugestões para dados que crescem (pacientes, procedimentos), não lista suspensa.
- Don't: marca dentro de quadrado colorido.
- Don't: barra lateral escura e quatro cartões iguais no Painel.
- Don't: tema escuro por inversão.
