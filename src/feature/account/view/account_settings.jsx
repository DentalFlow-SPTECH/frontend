import {
    Accessibility, ChevronRight, Hand, KeyRound, Palette, RotateCcw, ScanText, ShieldCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Alert, Avatar, Button, Card, ErrorState, Page, PageHeader, Skeleton, StatusPill } from '../../../component/ui/index.js';
import { changeTextScale, defaultPreferences, maximumTextScale, minimumTextScale, samePreferences, themes } from '../model/account_preferences.js';
import { useAccountSettingsViewModel } from '../view_model/use_account_settings_view_model.js';
import styles from './account_settings.module.css';

function SectionTitle({ icon: Icon, children }) {
    return <h2 className={styles.sectionTitle}><Icon aria-hidden="true"/><span>{children}</span></h2>;
}

function Appearance({ preferences, saving, save }) {
    const { textScale, theme } = preferences;
    return <Card className={styles.panel}>
        <div className={styles.heading}>
            <SectionTitle icon={Palette}>Aparência</SectionTitle>
            <Button size="sm" variant="ghost" icon={RotateCcw}
                disabled={saving || samePreferences(preferences, defaultPreferences)}
                onClick={() => save(defaultPreferences)}>Restaurar padrão</Button>
        </div>
        <div className={styles.textSize}>
            <div><h3 id="tamanho-texto">Tamanho do texto</h3><p>Ajuste a leitura em todas as telas, até 150%. Para aumentar mais, use o zoom do navegador: Ctrl e + (no Mac, Cmd e +).</p></div>
            <div className={styles.stepper} role="group" aria-labelledby="tamanho-texto">
                <button type="button" aria-label="Diminuir o texto" aria-disabled={saving || textScale <= minimumTextScale}
                    onClick={() => save({ textScale: changeTextScale(textScale, -1) })}><span aria-hidden="true">−</span></button>
                <output aria-label="Tamanho atual do texto">{textScale}%</output>
                <button type="button" aria-label="Aumentar o texto" aria-disabled={saving || textScale >= maximumTextScale}
                    onClick={() => save({ textScale: changeTextScale(textScale, 1) })}><span aria-hidden="true">+</span></button>
            </div>
        </div>
        <fieldset className={styles.themes}>
            <legend>Cores da interface</legend>
            <div className={styles.themeOptions}>
                {themes.map(option => <label key={option.value} className={styles.theme}>
                    <input type="radio" name="tema" value={option.value} checked={theme === option.value} aria-disabled={saving || undefined}
                        onChange={() => save({ theme: option.value })}/>
                    <span className={styles.palette} data-palette={option.value} aria-hidden="true"><i/><b/><b/></span>
                    <span className={styles.themeLabel}>{option.label}</span>
                    <span className={styles.themeMarker} aria-hidden="true"/>
                </label>)}
            </div>
        </fieldset>
    </Card>;
}

function AccessibilitySettings({ enabled, saving, save }) {
    return <Card className={styles.panel}>
        <SectionTitle icon={Accessibility}>Acessibilidade</SectionTitle>
        <div className={styles.librasRow}>
            <span className={styles.librasIcon}><Hand aria-hidden="true"/></span>
            <div className={styles.librasText}><h3 id="preferencia-libras">VLibras</h3>
                <p id="preferencia-libras-ajuda">Exibe o atalho para traduzir orientações da interface em Libras.</p>
            </div>
            <button type="button" className={styles.switch} role="switch" aria-checked={enabled}
                aria-labelledby="preferencia-libras" aria-describedby="preferencia-libras-ajuda" aria-disabled={saving || undefined}
                onClick={() => save({ vlibrasEnabled: !enabled })}>
                <span>{enabled ? 'Ativado' : 'Desativado'}</span><i aria-hidden="true"/>
            </button>
        </div>
    </Card>;
}

export function AccountSettingsPage() {
    const { preferences, loading, loadError, reload, save, saving, feedback, back, passwordBack } = useAccountSettingsViewModel();
    return <Page width="wide"><PageHeader title="Configurações da conta" back={back}/>
        {loading ? <Skeleton rows={2} height={120}/> : loadError ? <ErrorState error={loadError} onRetry={reload}/> :
            <div className={styles.layout}>
                <div className={styles.column}>
                    <Appearance preferences={preferences} save={save} saving={saving}/>
                    <AccessibilitySettings enabled={preferences.vlibrasEnabled} save={save} saving={saving}/>
                    {feedback?.error ? <Alert tone="danger" title="Não foi possível salvar as preferências">{feedback.message}</Alert> :
                        <p className={styles.feedback} role="status">{saving ? 'Salvando preferências…' : feedback?.message}</p>}
                </div>
                <div className={styles.column}>
                    <Card className={styles.panel}>
                        <SectionTitle icon={ScanText}>Prévia de leitura</SectionTitle>
                        <div className={styles.sample}><h3>Próxima consulta</h3><div className={styles.sampleRow}>
                            <Avatar name="Ana Clara" size="sm"/><span className={styles.sampleName}>
                                <strong>Ana Clara</strong><small>10:00 · Limpeza</small></span>
                            <StatusPill status="CONFIRMADO"/>
                        </div></div>
                    </Card>
                    <Card className={styles.panel}>
                        <SectionTitle icon={ShieldCheck}>Segurança</SectionTitle>
                        <Link className={styles.password} to="/minha-conta/senha" state={{ back: passwordBack }}><KeyRound aria-hidden="true"/>
                            <span><strong>Trocar senha</strong><small>Atualize sua senha de acesso.</small></span>
                            <ChevronRight aria-hidden="true"/>
                        </Link>
                    </Card>
                </div>
            </div>}
    </Page>;
}
