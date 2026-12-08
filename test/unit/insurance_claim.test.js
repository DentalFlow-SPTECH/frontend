import assert from 'node:assert/strict';
import test from 'node:test';
import {
    availableClaimActions, claimFormFrom, claimPayload, claimPriority, claimRemaining, claimStatus, claimsLink,
    editableClaim, emptyClaimForm, eventPayload, moneyOrUnknown, validateClaim, validateEvent, visitLabel,
} from '../../src/feature/insurance_claim/model/insurance_claim_model.js';
import { can, permissions } from '../../src/feature/auth/model/permissions.js';

const partial = { status: 'GLOSA_ABERTA', denied: 150, recovered: 70.25, details: { procedure: 'Coroa', operator: 'Convênio A', amount: 400 } };

test('valor desconhecido fica ausente e o formulário aceita valores brasileiros', () => {
    const empty = emptyClaimForm();
    assert.deepEqual(validateClaim(empty, false, true), { visit: 'Escolha um atendimento de convênio.', procedure: 'Informe o procedimento realizado.', operator: 'Informe o convênio.' });
    assert.equal(claimPayload({ ...empty, operator: ' Convênio A ' }).amount, null);
    assert.equal(moneyOrUnknown(null), 'Valor a confirmar');
    assert.equal(claimFormFrom({ procedure: 'Restauração', operator: 'Convênio A', amount: 125.5 }).amount, '125,5');
    const form = { ...empty, operator: ' Convênio A ', amount: '1.234,56', guide: ' 45 ', missingDocuments: ' Foto ' };
    assert.deepEqual(validateClaim(form, true, false), {});
    assert.deepEqual(claimPayload(form), { procedure: null, operator: 'Convênio A', amount: 1234.56, guide: '45', deadline: null, missingDocuments: 'Foto' });
    assert.ok(validateClaim({ ...form, amount: '-1' }, true, false).amount);
    assert.ok(validateClaim({ ...form, amount: '1,005' }, true, false).amount);
});

test('glosa total e parcial conservam o valor solicitado e só o saldo fica em aberto', () => {
    assert.equal(claimStatus(partial).label, 'Glosa parcial');
    assert.equal(claimStatus({ ...partial, denied: 400 }).label, 'Glosa total');
    assert.equal(claimStatus({ ...partial, status: 'ENCERRADA' }).label, 'Perda confirmada');
    assert.equal(claimRemaining(partial), 79.75);
    assert.equal(claimPriority({ ...partial, status: 'PRONTA_ENVIO' }).action, 'Registrar envio');
    assert.equal(claimPriority({ ...partial, status: 'EM_RECURSO' }).action, 'Acompanhar recurso');
    assert.equal(claimPriority(partial).action, 'Revisar glosa parcial');
    assert.equal(claimPriority({ ...partial, status: 'AGUARDANDO_COMPROVANTES' }).action, 'Providenciar comprovantes');
    assert.ok(editableClaim('AGUARDANDO_COMPROVANTES'));
    assert.equal(editableClaim('ENCERRADA'), false);
    assert.deepEqual(availableClaimActions('SEM_GLOSA'), []);
    assert.ok(availableClaimActions('EM_RECURSO').includes('REGISTRAR_RECUPERACAO'));
});

test('validação de retorno restringe a glosa e a recuperação aos seus valores de referência', () => {
    const form = { amount: '150', note: ' Documento faltante ', date: '2026-10-29' };
    assert.deepEqual(validateEvent('REGISTRAR_GLOSA', form, partial), {});
    assert.deepEqual(eventPayload(form), { amount: 150, note: 'Documento faltante', date: '2026-10-29' });
    assert.ok(validateEvent('REGISTRAR_GLOSA', { ...form, amount: '450' }, partial).amount);
    assert.ok(validateEvent('REGISTRAR_RECUPERACAO', form, partial).amount);
    assert.ok(validateEvent('REGISTRAR_RECUPERACAO', { ...form, amount: '' }, partial).amount);
    assert.equal(validateEvent('ENCERRAR', { ...form, note: '', date: '' }, partial).note, 'Informe o motivo.');
    assert.equal(validateEvent('ENCERRAR', { ...form, note: '', date: '' }, partial).date, 'Informe a data.');
});

test('acesso aos convênios usa permissões efetivas e os links carregam mês e filtros', () => {
    assert.equal(can({ accessLevel: 'DENTISTA' }, permissions.claimRead), false);
    const reception = { accessLevel: 'RECEPCIONISTA', permissions: [permissions.claimRead] };
    assert.ok(can(reception, permissions.claimRead));
    assert.equal(can(reception, permissions.claimCreate), false);
    assert.equal(claimsLink('2026-10', 2, '/3', { page: 4 }), '/convenios/3?mes=2026-10&dentista=2&pagina=4');
    assert.equal(claimsLink('2026-10', '', '/novo', { mapId: 45 }), '/convenios/novo?mes=2026-10&mapa=45');
    assert.equal(visitLabel({ date: '2026-10-10', lineNumber: 2 }), 'Procedimento a identificar · 10/10/2026 · linha 2');
});
