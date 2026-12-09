export const isDentist = user => user?.accessLevel === 'DENTISTA';
export const roleLabel = accessLevel => ({ DENTISTA: 'Dentista', RECEPCIONISTA: 'Recepção', ADMIN: 'Administrador do sistema' })[accessLevel] ?? 'Recepção';

export function validateLogin({ login, password }) {
    const errors = {};
    if (!login.trim())
        errors.login = 'Informe o seu usuário.';
    if (!password)
        errors.password = 'Informe a sua senha.';
    return errors;
}

export function newPasswordError(password, login) {
    if (password.length < 8)
        return 'A senha precisa ter pelo menos 8 caracteres.';
    if (password.trim().toLowerCase() === login.trim().toLowerCase())
        return 'Escolha uma senha diferente do seu usuário.';
    if (!/\p{L}/u.test(password) || !/\p{Nd}/u.test(password))
        return 'Use letras e números na senha.';
    if (new TextEncoder().encode(password).length > 72)
        return 'Escolha uma senha mais curta.';
}

export function validatePasswordChange(form, login) {
    const errors = {};
    if (!form.currentPassword)
        errors.currentPassword = 'Informe a sua senha atual.';
    const invalid = newPasswordError(form.newPassword, login);
    if (invalid || form.currentPassword === form.newPassword)
        errors.newPassword = invalid ?? 'Escolha uma senha diferente da atual.';
    if (!form.confirmation || form.confirmation !== form.newPassword)
        errors.confirmation = 'Repita a nova senha.';
    return errors;
}

export function greeting(date = new Date()) {
    const hour = date.getHours();
    return hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';
}
