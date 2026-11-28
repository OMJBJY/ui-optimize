import { extension_settings } from '../../../extensions.js';
import { saveSettingsDebounced } from '../../../../script.js';

const KEY = 'ui-optimize';
const MODES = {
    balanced: { label: '均衡（图清晰 + 字清楚）', dim: 0.9, veil: 0.22, panel: 0.45, weight: 500 },
    image: { label: '图优先', dim: 1, veil: 0, panel: 0.62, weight: 600 },
    text: { label: '字优先', dim: 0.55, veil: 0.35, panel: 0.35, weight: 600 },
};
const SCHEMES = {
    black: { label: '深黑', rgb: '0, 0, 0' },
    ink: { label: '墨蓝', rgb: '16, 26, 44' },
    forest: { label: '墨绿', rgb: '14, 34, 28' },
    plum: { label: '深紫', rgb: '28, 18, 42' },
    brown: { label: '暖褐', rgb: '42, 28, 20' },
    white: { label: '白瓷', rgb: '244, 244, 244' },
};
const DEFAULTS = {
    enabled: true, scrim: true, stroke: false, mode: 'balanced',
    dim: 0.9, veil: 0.22, panel: 0.45, weight: 500,
    scheme: 'black', bg: '0, 0, 0',
};

function settings() {
    if (!extension_settings[KEY]) {
        extension_settings[KEY] = { ...DEFAULTS };
    }
    for (const k of Object.keys(DEFAULTS)) {
        if (extension_settings[KEY][k] === undefined) {
            extension_settings[KEY][k] = DEFAULTS[k];
        }
    }
    return extension_settings[KEY];
}

function rgbToFg(rgb) {
    const parts = String(rgb).split(',').map(x => Number(x.trim()));
    if (parts.length < 3 || parts.some(n => Number.isNaN(n))) {
        return '#f5f5f5';
    }
    const lum = (parts[0] * 0.299 + parts[1] * 0.587 + parts[2] * 0.114);
    return lum > 150 ? '#202020' : '#f5f5f5';
}

function hexToRgb(hex) {
    const h = String(hex || '').replace('#', '');
    if (h.length !== 6) {
        return null;
    }
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    if ([r, g, b].some(n => Number.isNaN(n))) {
        return null;
    }
    return `${r}, ${g}, ${b}`;
}

function rgbToHex(rgb) {
    return '#' + String(rgb).split(',').map(x => Number(x.trim()).toString(16).padStart(2, '0')).join('');
}

function apply() {
    const s = settings();
    document.body.classList.toggle('uiopt-on', Boolean(s.enabled));
    document.body.classList.toggle('uiopt-scrim', Boolean(s.scrim) && Boolean(s.enabled));
    document.body.classList.toggle('uiopt-stroke', Boolean(s.stroke) && Boolean(s.enabled));
    const root = document.body.style;
    root.setProperty('--uiopt-dim', String(s.dim));
    root.setProperty('--uiopt-veil', String(s.veil));
    root.setProperty('--uiopt-panel', String(s.panel));
    root.setProperty('--uiopt-weight', String(s.weight));
    root.setProperty('--uiopt-bg', String(s.bg));
    root.setProperty('--uiopt-fg', rgbToFg(s.bg));
}

function syncInputs() {
    const s = settings();
    $('#uiopt_mode').val(s.mode);
    $('#uiopt_scheme').val(s.scheme);
    $('#uiopt_color').val(rgbToHex(s.bg));
    $('#uiopt_dim').val(s.dim);
    $('#uiopt_dim_val').text(Number(s.dim).toFixed(2));
    $('#uiopt_panel').val(s.panel);
    $('#uiopt_panel_val').text(Number(s.panel).toFixed(2));
    $('#uiopt_veil').val(s.veil);
    $('#uiopt_veil_val').text(Number(s.veil).toFixed(2));
}

jQuery(async () => {
    const s = settings();

    const modeOpts = Object.entries(MODES).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')
        + '<option value="custom">自定义</option>';
    const schemeOpts = Object.entries(SCHEMES).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')
        + '<option value="custom">自定义</option>';

    const html = `
    <div class="inline-drawer">
        <div class="inline-drawer-toggle inline-drawer-header">
            <b>UI 优化</b>
            <div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>
        </div>
        <div class="inline-drawer-content">
            <label class="checkbox_label">
                <input id="uiopt_enabled" type="checkbox" ${s.enabled ? 'checked' : ''}>
                <span>启用</span>
            </label>
            <label class="uiopt-row"><span>方案</span><select id="uiopt_mode">${modeOpts}</select></label>
            <label class="uiopt-row"><span>配色</span><select id="uiopt_scheme">${schemeOpts}</select></label>
            <label class="uiopt-row"><span>取色</span><input id="uiopt_color" type="color" value="#000000"></label>
            <label class="checkbox_label">
                <input id="uiopt_scrim" type="checkbox" ${s.scrim ? 'checked' : ''}>
                <span>半透明面板</span>
            </label>
            <label class="uiopt-row"><span>面板浓度</span><input id="uiopt_panel" type="range" min="0.2" max="0.95" step="0.05" value="${s.panel}"><span id="uiopt_panel_val">${Number(s.panel).toFixed(2)}</span></label>
            <label class="uiopt-row"><span>黑纱浓度</span><input id="uiopt_veil" type="range" min="0" max="0.6" step="0.02" value="${s.veil}"><span id="uiopt_veil_val">${Number(s.veil).toFixed(2)}</span></label>
            <label class="uiopt-row"><span>背景亮度</span><input id="uiopt_dim" type="range" min="0.3" max="1" step="0.05" value="${s.dim}"><span id="uiopt_dim_val">${Number(s.dim).toFixed(2)}</span></label>
            <label class="checkbox_label">
                <input id="uiopt_stroke" type="checkbox" ${s.stroke ? 'checked' : ''}>
                <span>文字描边</span>
            </label>
        </div>
    </div>`;

    $('#extensions_settings2').append(html);
    syncInputs();

    $('#uiopt_enabled').on('input', function () {
        settings().enabled = this.checked;
        apply();
        saveSettingsDebounced();
    });

    $('#uiopt_scrim').on('input', function () {
        settings().scrim = this.checked;
        apply();
        saveSettingsDebounced();
    });

    $('#uiopt_stroke').on('input', function () {
        settings().stroke = this.checked;
        apply();
        saveSettingsDebounced();
    });

    $('#uiopt_mode').on('change', function () {
        const s2 = settings();
        s2.mode = this.value;
        const m = MODES[this.value];
        if (m) {
            s2.dim = m.dim;
            s2.veil = m.veil;
            s2.panel = m.panel;
            s2.weight = m.weight;
        }
        syncInputs();
        apply();
        saveSettingsDebounced();
    });

    $('#uiopt_scheme').on('change', function () {
        const s2 = settings();
        const name = this.value;
        s2.scheme = name;
        const sc = SCHEMES[name];
        if (sc) {
            s2.bg = sc.rgb;
        }
        syncInputs();
        apply();
        saveSettingsDebounced();
    });

    $('#uiopt_color').on('input', function () {
        const s2 = settings();
        const rgb = hexToRgb(this.value);
        if (!rgb) {
            return;
        }
        s2.bg = rgb;
        s2.scheme = 'custom';
        $('#uiopt_scheme').val('custom');
        apply();
        saveSettingsDebounced();
    });

    $('#uiopt_panel').on('input', function () {
        const s2 = settings();
        const v = Number(this.value);
        s2.panel = v;
        s2.mode = 'custom';
        $('#uiopt_panel_val').text(v.toFixed(2));
        $('#uiopt_mode').val('custom');
        apply();
        saveSettingsDebounced();
    });

    $('#uiopt_veil').on('input', function () {
        const s2 = settings();
        const v = Number(this.value);
        s2.veil = v;
        s2.mode = 'custom';
        $('#uiopt_veil_val').text(v.toFixed(2));
        $('#uiopt_mode').val('custom');
        apply();
        saveSettingsDebounced();
    });

    $('#uiopt_dim').on('input', function () {
        const s2 = settings();
        const v = Number(this.value);
        s2.dim = v;
        s2.mode = 'custom';
        $('#uiopt_dim_val').text(v.toFixed(2));
        $('#uiopt_mode').val('custom');
        apply();
        saveSettingsDebounced();
    });

    apply();
});
