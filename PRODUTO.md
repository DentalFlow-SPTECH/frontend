# Dental Flow

Sistema de clínica odontológica: agenda, pacientes, mapa do dia, estoque e painel do mês. Fontes: `README.md`, `../documentos/1_SPC/c_design/dental_flow_ap_clinic_SPC_design.md` e o PRD do kit `sistema-clinica-conversa`, derivado deste produto. Criado em 05/12/2026 na Fase 0 do plano de melhorias (`../documentos/0_Context/c_delivery/dental_flow_ap_clinic_SPC_improvement_plan.md`).

## Quem usa
- **Perfis:** dentista responsável, que é a dona (perfil `DENTISTA`: vê tudo, inclusive Painel, Mapa do dia, Estoque e cadastros da clínica); recepção (perfil `RECEPCIONISTA`: Hoje, Agenda e Pacientes, sem áreas financeiras).
- **Familiaridade com tecnologia:** baixa. O que usam o dia inteiro é WhatsApp, Instagram e aplicativos de transporte (perfil do dono do kit, G16).
- **Letramento, idade, necessidades de acessibilidade conhecidas:** sem pesquisa. Hipótese: dona com mais de 45 anos, recepção com letramento variado.
- **publicos:** [idosos, baixa-visao, daltonismo, mobilidade] <!-- hipótese, sem pesquisa com as usuárias -->
- **superficie:** interna
- **Aparelho e situação:** recepção no computador o dia todo, com o telefone tocando; dona no celular entre atendimentos e no computador para o painel e o mapa do dia.

## O que precisam fazer
- **Tarefa mais frequente:** agendar e atualizar a situação das consultas. Dezenas de vezes por dia.
- **Jornada principal:** recepção, no computador, abre Hoje, encontra um horário livre na Agenda, agenda o paciente e confirma por WhatsApp. Resultado: a consulta aparece na grade com a situação "Agendado". Fonte: SDD (RF-01 a RF-09, RF-53).
- **Meta de cliques para ela:** até 5 da tela Hoje até a consulta salva, sem contar a digitação.
- **Outras tarefas, em ordem:** dar baixa na consulta (concluído, faltou, cancelado); cadastrar paciente com CEP; lançar e fechar o mapa do dia; registrar entrada e saída de material; ver o painel do mês e acompanhar cobranças de convênio.
- **A decisão que a tela principal precisa ajudar a tomar:** Hoje mostra quem vem agora e o que falta confirmar. O Painel mostra como o mês vai fechar e quais comprovantes, glosas e recursos de convênio exigem atenção.

## Mundo do produto
Consulta, paciente, dentista, procedimento, ficha, mapa do dia (folha de caixa por dentista e dia, com atendimentos, despesas e vales), conferência e fechamento do mapa, convênio, prótese (moldagem, mordida, prova, entrega), estoque de material, retorno do paciente, confirmação por WhatsApp.

## Referências
- **Gosto de:** aplicativos de conversa (lista com iniciais, nome e horário; "Desfazer"), barra de abas no celular, folha inferior.
- **Não quero parecer com:** painel administrativo genérico (barra lateral escura, quatro cartões iguais, gráfico de área).
- **Exigências de quem usa ou contrata:** agenda em grade semanal, com horas num eixo e dias no outro, pedida pelo grupo.

## Marca
Existe e está aprovada: "direção A · Conversa", de 28/10/2026. Símbolo do dente em verde, sem quadrado, com o nome "Dental Flow" em duas cores. Verde `#0D6E66`, fundo creme `#F6F2EC`, fonte Figtree. Detalhes em `DESIGN.md`. Não mudar sem nova aprovação.

## Limites
- **Stack e bibliotecas:** React 19, Vite, JSX, CSS Modules, axios, Radix (diálogo, menu e aviso), lucide-react. Sem Tailwind e sem o visual padrão do shadcn.
- **Dados:** API Spring Boot em `/dentalflow-api/v1`. Os dados da demonstração no Docker são fictícios.
- **Fora do escopo:** orçamentos, odontograma e caixa independente, até decisão.
