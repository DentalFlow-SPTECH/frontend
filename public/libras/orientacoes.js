const orientations = {
    hoje: ['Início. Consulte os atendimentos de hoje em ordem de horário.', 'Selecione um dia da semana ou escolha um dentista para filtrar as consultas.'],
    agenda: ['Agenda. Veja as consultas por dia, semana ou mês.', 'Escolha Agendar consulta para abrir o formulário.'],
    pacientes: ['Pacientes. Use a busca para encontrar um cadastro.', 'Escolha Novo paciente para abrir o formulário de cadastro.'],
    painel: ['Painel. Acompanhe os resultados e as pendências da clínica.', 'Use os botões de mês e os filtros de dentista para consultar o período.'],
    convenios: ['Convênios. Consulte as cobranças e os comprovantes pendentes.', 'Abra um procedimento para ver a situação e seu histórico.'],
    mapa: ['Mapa do dia. Consulte os mapas de atendimento.', 'Abra um mapa para conferir o resumo antes do fechamento.'],
    estoque: ['Estoque. Consulte os materiais e equipamentos da clínica.', 'Abra um material para ver as movimentações.'],
    clinica: ['Clínica. Consulte os dados gerais, dentistas e procedimentos.', 'Pessoas com o perfil Dentista também podem gerenciar os acessos.'],
    'minha-conta': ['Configurações da conta. Ajuste o tamanho do texto e escolha as cores da interface.', 'Na seção Segurança, escolha Trocar senha.'],
};
const section = window.location.hash.slice(1);
const guidance = Object.hasOwn(orientations, section) ? orientations[section] : orientations.hoje;
const list = document.getElementById('orientacoes');
for (const text of guidance) {
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    list.append(paragraph);
}

const script = document.createElement('script');
script.src = 'https://vlibras.gov.br/app/vlibras-plugin.js';
script.referrerPolicy = 'no-referrer';
script.addEventListener('error', () => { document.getElementById('erro').hidden = false; });
document.head.append(script);
