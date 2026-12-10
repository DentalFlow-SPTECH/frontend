import { useLocation } from 'react-router-dom';
import { Card, Field, FormGrid, FormPage, Input } from '../../../component/ui/index.js';
import { usePasswordViewModel } from '../view_model/use_password_view_model.js';

const fields = [
    ['currentPassword', 'Senha atual', 'current-password'],
    ['newPassword', 'Nova senha', 'new-password', 'Use pelo menos 8 caracteres, com letras e números, e uma senha diferente do usuário.'],
    ['confirmation', 'Confirmar nova senha', 'new-password'],
];

export function PasswordPage() {
    const vm = usePasswordViewModel();
    const { state } = useLocation();
    const back = state?.back ?? { to: '/minha-conta/configuracoes', label: 'Configurações' };
    return <FormPage title="Trocar minha senha" subtitle="A troca encerra os acessos nos outros dispositivos."
        vm={vm} back={back} submitLabel="Salvar nova senha">
        <Card><FormGrid>
            {fields.map(([key, label, autocomplete, hint]) => <Field key={key} className="full" label={label} hint={hint} error={vm.errors[key]}>
                <Input type="password" autoComplete={autocomplete} value={vm.form[key]} onChange={event => vm.change(key, event.target.value)}/>
            </Field>)}
        </FormGrid></Card>
    </FormPage>;
}
