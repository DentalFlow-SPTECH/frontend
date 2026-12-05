# Diagnóstico da Fase 0 — verificador do kit

Rodado em 05/12/2026 com `kit.mjs verificar` (kit-frontend 3.2.0) em 17 telas do sistema no Docker (`localhost:5180`), já logado com o usuário de demonstração `ana`, por meio de um proxy local que injeta a sessão. Tamanhos: 1440 × 900, 768 × 1024, 375 × 812 com toque e 320 × 256 (zoom de 400%). Públicos do `PRODUTO.md`: idosos, baixa visão, daltonismo e mobilidade, todos como hipótese.

Telas: Hoje, Agenda (semana), Nova consulta, Pacientes, Ficha do paciente, Novo paciente, Clínica, Dentistas, Procedimentos, Novo usuário, Painel, Mapa do dia (lista, detalhe e novo), Estoque, Detalhe do material e Entrar.

## Falhas

| Falha | Telas | Causa provável | Correção |
| --- | --- | --- | --- |
| Camadas fixas cobrem de 53% a 79% da altura em 320 × 256 | Todas as logadas | Barra superior e barra de abas fixas | Abaixo de 480 px de altura, as barras rolam com a página (regra do kit) |
| Rolagem horizontal em 320 px | Todas | `body { min-width: 320px }` mais a barra de rolagem | Tirar o `min-width` e conferir os chips do Painel e da Agenda |
| Nome acessível diferente do texto visível (WCAG 2.5.3) | Todas: o logo diz "DentalFlow" na tela e "Dental Flow — Hoje" para o leitor. Dentistas e Procedimentos: "Editar X" contra o texto da linha | `aria-label` que substitui o texto visível | O nome acessível começa pelo texto visível |
| Controle só com ícone | Agenda e Painel (setas de período), Mapa (setas de mês), Pacientes (WhatsApp em 20 linhas), Novo usuário e Entrar ("Mostrar senha") | Ícone sem rótulo visível | Rótulo visível curto ou dica junto do ícone (o público inclui idosos) |
| Anel de foco com contraste de 2,56:1 | Novo mapa do dia, botão Cancelar | Cor do anel sobre o fundo do botão | Anel com `--ring` e afastamento |

## Avisos

- **Fontes em px:** 167 declarações em px e nenhuma em rem; o tamanho de letra escolhido no navegador é ignorado.
- **Sem link "Pular para o conteúdo":** a primeira parada do Tab é a ação da tela.
- **Alvos menores que 44 px no toque:** logo (34 px), chips (40), alternância Dia/3 dias/Mês (38), links Voltar (36), Materiais/Equipamentos (38), paginação (42).
- **Ação repetida na primeira dobra:** o link Voltar ("Pacientes", "Clínica", "Estoque", "Mapa do dia") repete a navegação principal.
- **Rolagem presa:** a Agenda no celular tem área com rolagem própria dentro da página.
- **Sinais de "cara de IA":** ícone de faíscas em Procedimentos (14), Clínica e Nova consulta; grade de cartões iguais em Clínica e no Detalhe do material; cartão dentro de cartão em Novo usuário; frase "em um só lugar" na tela Entrar.

## Limites desta verificação

- Todas as telas usam a mesma URL com `#`, e o verificador salvou as capturas na mesma pasta (`design/verificacao/index`). Só ficaram as imagens da última tela; o relatório em texto é por tela.
- Não houve teste com leitor de tela real, com pessoas nem com estados que dependem de interação (diálogos, folha inferior, erros de formulário).
- O roteiro manual de `references/qualidade/acessibilidade.md` fica para a Fase 5.

## Destino

As correções entram na Fase 5 do plano. As que mudam a aparência (rótulos visíveis nos ícones, faíscas, barras em janela baixa, alvos maiores) serão mostradas em imagem antes do código.
