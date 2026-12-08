import { useRef, useState } from 'react';
import { useAuth, useRepository } from '../../../app/app_provider.jsx';
import { useClearToastGroup, useToast } from '../../../component/ui/index.js';
import { firstName } from '../../../component/format.js';
import { appointmentStatusPermission, can, permissions } from '../../auth/model/permissions.js';
import { nextStatus } from '../model/agenda_model.js';

const doneMessage = {
    CONFIRMADO: name => `Consulta de ${name} confirmada`,
    EM_ATENDIMENTO: name => `Atendimento de ${name} iniciado`,
    CONCLUIDO: name => `Atendimento de ${name} concluído`,
    CANCELADO: name => `Consulta de ${name} cancelada`,
    FALTOU: name => `Falta de ${name} registrada`,
    AGENDADO: () => 'Situação restaurada',
};

// Mudança de situação (PATCH /appointment/{id}/status). Cancelado e Faltou não reabrem (regra da API),
// por isso pedem confirmação e não oferecem "Desfazer".
export function useAppointmentActions(onChanged) {
    const repository = useRepository('agenda');
    const { user } = useAuth();
    const toast = useToast();
    const clearToast = useClearToastGroup();
    const changing = useRef(false);
    const [busy, setBusy] = useState('');
    const [confirm, setConfirm] = useState(null);
    const allows = status => can(user, appointmentStatusPermission(status));

    async function change(item, status, { offerUndo = true } = {}) {
        if (changing.current || !allows(status))
            return;
        changing.current = true;
        const group = `consulta:${item.id}`;
        clearToast(group);
        setBusy(status);
        try {
            const updated = await repository.setStatus(item.id, status);
            onChanged?.(updated);
            const reversible = offerUndo && allows(item.status) && !['CANCELADO', 'FALTOU'].includes(status);
            toast({
                group,
                title: (doneMessage[status] ?? doneMessage.AGENDADO)(firstName(item.patientName)),
                action: reversible ? { label: 'Desfazer', onClick: () => change(updated, item.status, { offerUndo: false }) } : undefined,
            });
        }
        catch (error) {
            toast({ group, tone: 'danger', title: 'Não foi possível mudar a situação', description: error.message });
        }
        finally {
            changing.current = false;
            setBusy('');
            setConfirm(null);
        }
    }

    return {
        canCreate: can(user, permissions.appointmentCreate),
        canEdit: can(user, permissions.appointmentEdit),
        allows,
        busy,
        confirm,
        askConfirm: setConfirm,
        closeConfirm: () => setConfirm(null),
        change,
        advance: item => change(item, nextStatus(item.status)),
    };
}
