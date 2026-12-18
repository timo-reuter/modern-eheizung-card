/**
 * Modern E-Heizung Card for Home Assistant (v1.0)
 * Design-System passend zu modern-klima-card, modern-temp-card,
 * modern-mehrfach-dimm-schalter, modern-mehrfach-schalter, modern-rollo-schalter:
 * - Ein/Aus-Schalter (Steckdose)
 * - Momentanverbrauch: unter 1000 W in Watt, ab 1001 W in kW
 * - Gesamtverbrauch mit 2 Kommastellen kWh inkl. Kosten (0,27 EUR/kWh)
 * - Klick auf den Zaehler klappt Tag / Woche / Monat / Jahr auf (inkl. Kosten)
 * - Icon-Badge oben links (42x42, radius 12px), Ambient-Glow oben links
 * - Akzentfarbe verborgen im Zahnrad-Menue (4 Swatches)
 * - Dark- & Light-Mode ueber HA-Theme-Variablen, keine externen Abhaengigkeiten
 * - Visueller UI-Editor (getConfigElement) & getStubConfig
 */

class ModernEHeizungCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._config = {};
    this._hass = null;
    this._structKey = '';
    this._uid = 'meh-' + Math.random().toString(36).slice(2, 9);
    this._open = false;
    this._gear = false;
    this._accent = null;
  }

  static getStubConfig(hass) {
    let sw = '';
    let pw = '';
    let en = '';
    if (hass && hass.states) {
      const ids = Object.keys(hass.states);
      sw = ids.find((id) => id.startsWith('switch.')) || '';
      pw = ids.find((id) => id.startsWith('sensor.') && hass.states[id].attributes?.device_class === 'power') || '';
      en = ids.find((id) => id.startsWith('sensor.') && hass.states[id].attributes?.device_class === 'energy') || '';
    }
    return {
      title: 'E-Heizung',
      subtitle: 'Heizung Kinderzimmer',
      switch_entity: sw,
      power_entity: pw,
      energy_entity: en,
      price_per_kwh: 0.27,
      accent_color: '#f97316'
    };
  }

  static getConfigElement() {
    return document.createElement('modern-eheizung-card-editor');
  }

  setConfig(config) {
    if (!config) throw new Error('Ungueltige Konfiguration');
    const numOr = (v, fb) => {
      const n = Number(v);
      return Number.isFinite(n) ? n : fb;
    };

    this._config = {
      title: config.title !== undefined ? String(config.title) : 'E-Heizung',
      subtitle: config.subtitle !== undefined ? String(config.subtitle) : 'Heizung Kinderzimmer',
      switch_entity: config.switch_entity ? String(config.switch_entity).trim() : '',
      power_entity: config.power_entity ? String(config.power_entity).trim() : '',
      energy_entity: config.energy_entity ? String(config.energy_entity).trim() : '',
      day_entity: config.day_entity ? String(config.day_entity).trim() : '',
      week_entity: config.week_entity ? String(config.week_entity).trim() : '',
      month_entity: config.month_entity ? String(config.month_entity).trim() : '',
      year_entity: config.year_entity ? String(config.year_entity).trim() : '',
      cost_entity: config.cost_entity ? String(config.cost_entity).trim() : '',
      cost_total_entity: config.cost_total_entity ? String(config.cost_total_entity).trim() : '',
      price_per_kwh: numOr(config.price_per_kwh, 0.27),
      accent_color: config.accent_color || '#f97316',
      max_power: numOr(config.max_power, 2000)
    };

    const stored = this._readStoredAccent();
    this._accent = stored || this._config.accent_color;

    const nextKey = JSON.stringify({
      sw: Boolean(this._config.switch_entity),
      pw: Boolean(this._config.power_entity),
      en: Boolean(this._config.energy_entity)
    });

    if (nextKey !== this._structKey) {
      this._structKey = nextKey;
      this._renderSkeleton();
    }

    this._updateState();
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._structKey) return;
    this._updateState();
  }

  getCardSize() {
    return 5;
  }

  getGridOptions() {
    return { columns: 'full', min_columns: 6 };
  }

  _storageKey() {
    return 'meh-accent-' + (this._config.switch_entity || this._config.energy_entity || 'default');
  }

  _readStoredAccent() {
    try {
      return window.localStorage.getItem(this._storageKey());
    } catch (e) {
      return null;
    }
  }

  _storeAccent(color) {
    try {
      window.localStorage.setItem(this._storageKey(), color);
    } catch (e) {
      /* ignore */
    }
  }

  _esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  _num(entityId) {
    if (!entityId || !this._hass?.states?.[entityId]) return null;
    const raw = this._hass.states[entityId].state;
    if (raw === 'unavailable' || raw === 'unknown' || raw === '' || raw === null) return null;
    const parsed = parseFloat(String(raw).replace(',', '.'));
    return Number.isFinite(parsed) ? parsed : null;
  }

  _fmt(val, decimals = 1) {
    if (val === null || !Number.isFinite(val)) return '–';
    return val.toLocaleString('de-DE', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  _isOn() {
    const st = this._hass?.states?.[this._config.switch_entity];
    return Boolean(st && st.state === 'on');
  }

  _accentSoft(hex) {
    const h = String(hex || '#f97316').replace('#', '');
    const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
    const r = parseInt(full.slice(0, 2), 16) || 249;
    const g = parseInt(full.slice(2, 4), 16) || 115;
    const b = parseInt(full.slice(4, 6), 16) || 22;
    return 'rgba(' + r + ',' + g + ',' + b + ',0.16)';
  }

  _accentBorder(hex) {
    const h = String(hex || '#f97316').replace('#', '');
    const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
    const r = parseInt(full.slice(0, 2), 16) || 249;
    const g = parseInt(full.slice(2, 4), 16) || 115;
    const b = parseInt(full.slice(4, 6), 16) || 22;
    return 'rgba(' + r + ',' + g + ',' + b + ',0.42)';
  }

  _renderSkeleton() {
    const c = this._config;
    const uid = this._uid;

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          --meh-bg: var(--ha-card-background, var(--card-background-color, #18191c));
          --meh-surface: var(--secondary-background-color, rgba(255, 255, 255, 0.04));
          --meh-border: var(--divider-color, rgba(255, 255, 255, 0.09));
          --meh-text: var(--primary-text-color, #f3f4f6);
          --meh-muted: var(--secondary-text-color, #9ca3af);
          --meh-radius: var(--ha-card-border-radius, 20px);
          --meh-accent: ${this._esc(this._accent)};
          --meh-accent-soft: ${this._accentSoft(this._accent)};
          --meh-accent-border: ${this._accentBorder(this._accent)};
        }

        ha-card {
          position: relative;
          background: var(--meh-bg);
          color: var(--meh-text);
          border-radius: var(--meh-radius);
          border: 1px solid var(--meh-border);
          padding: 18px 20px;
          box-sizing: border-box;
          font-family: var(--paper-font-body1_-_font-family, system-ui, -apple-system, sans-serif);
          overflow: hidden;
        }

        .ambient-glow {
          position: absolute;
          top: -72px;
          left: -40px;
          width: 280px;
          height: 190px;
          border-radius: 50%;
          background: var(--meh-accent);
          opacity: 0.22;
          filter: blur(58px);
          pointer-events: none;
          transition: background-color 0.3s ease;
        }

        .inner { position: relative; }

        .head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 14px;
          gap: 10px;
        }

        .id { display: flex; align-items: center; gap: 13px; min-width: 0; }

        .badge {
          width: 42px;
          height: 42px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--meh-surface);
          border: 1px solid var(--meh-border);
          color: var(--meh-accent);
          flex-shrink: 0;
          transition: color 0.25s ease;
        }
        .badge svg { width: 20px; height: 20px; }

        .title { font-size: 1.05rem; font-weight: 700; }
        .sub { font-size: 0.78rem; color: var(--meh-muted); margin-top: 2px; }

        .controls { display: flex; align-items: center; gap: 8px; }

        .gear {
          width: 32px;
          height: 32px;
          border-radius: 10px;
          border: 1px solid var(--meh-border);
          background: var(--meh-surface);
          color: var(--meh-muted);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .gear:hover { color: var(--meh-text); border-color: var(--meh-accent); }
        .gear.active { color: var(--meh-text); border-color: var(--meh-accent); }
        .gear svg { width: 15px; height: 15px; }

        .switch {
          width: 52px;
          height: 28px;
          border-radius: 14px;
          background: var(--meh-border);
          position: relative;
          cursor: pointer;
          transition: background-color 0.2s ease;
          display: block;
          border: none;
          padding: 0;
        }
        .switch span {
          position: absolute;
          top: 3px;
          left: 3px;
          width: 22px;
          height: 22px;
          border-radius: 50%;
          background: #fff;
          transition: left 0.2s ease;
        }
        .switch.on { background: var(--meh-accent); }
        .switch.on span { left: 27px; }

        .hero {
          background: var(--meh-surface);
          border: 1px solid var(--meh-border);
          border-radius: 14px;
          padding: 16px;
          margin-bottom: 12px;
        }
        .label {
          font-size: 0.72rem;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: var(--meh-muted);
        }
        .value {
          font-size: 2rem;
          font-weight: 700;
          margin-top: 4px;
          font-variant-numeric: tabular-nums;
        }
        .value small { font-size: 0.9rem; font-weight: 500; color: var(--meh-muted); margin-left: 4px; }

        .bar {
          height: 6px;
          border-radius: 3px;
          background: var(--meh-border);
          margin-top: 12px;
          overflow: hidden;
        }
        .bar i {
          display: block;
          height: 100%;
          width: 0;
          background: var(--meh-accent);
          border-radius: 3px;
          transition: width 0.35s ease;
        }

        .meter {
          background: var(--meh-surface);
          border: 1px solid var(--meh-border);
          border-radius: 14px;
          padding: 16px;
        }
        .meter-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          cursor: pointer;
          width: 100%;
          background: none;
          border: none;
          color: inherit;
          text-align: left;
          padding: 0;
          font: inherit;
        }
        .meter-val { font-size: 1.5rem; font-weight: 700; font-variant-numeric: tabular-nums; }
        .meter-val small { font-size: 0.8rem; color: var(--meh-muted); font-weight: 500; }
        .cost { font-size: 0.85rem; color: var(--meh-accent); font-weight: 600; margin-top: 2px; }
        .chev { color: var(--meh-muted); font-size: 0.8rem; transition: transform 0.2s ease; }
        .chev.open { transform: rotate(180deg); }

        .detail {
          margin-top: 12px;
          border-top: 1px solid var(--meh-border);
          padding-top: 12px;
          display: none;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
        }
        .detail.open { display: grid; }

        .cell {
          background: var(--meh-bg);
          border: 1px solid var(--meh-border);
          border-radius: 10px;
          padding: 10px 12px;
        }
        .cell .k { font-size: 0.7rem; color: var(--meh-muted); text-transform: uppercase; letter-spacing: 0.05em; }
        .cell .v { font-size: 1rem; font-weight: 700; margin-top: 3px; font-variant-numeric: tabular-nums; }
        .cell .c { font-size: 0.75rem; color: var(--meh-accent); margin-top: 1px; }

        .panel {
          display: none;
          margin-top: 12px;
          padding: 13px;
          border-radius: 12px;
          background: var(--meh-surface);
          border: 1px solid var(--meh-border);
        }
        .panel.open { display: block; }
        .panel-title { font-size: 0.82rem; font-weight: 600; margin-bottom: 10px; }
        .row { display: flex; align-items: center; gap: 8px; font-size: 0.78rem; color: var(--meh-muted); }
        .swatches { display: inline-flex; gap: 6px; }
        .swatch {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          border: 2px solid rgba(255, 255, 255, 0.2);
          cursor: pointer;
          display: block;
          padding: 0;
          background: none;
        }
        .swatch.active { border-color: #fff; }
      </style>

      <ha-card>
        <div class="ambient-glow"></div>
        <div class="inner">
          <div class="head">
            <div class="id">
              <div class="badge">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/></svg>
              </div>
              <div>
                <div class="title">${this._esc(c.title)}</div>
                <div class="sub">${this._esc(c.subtitle)}</div>
              </div>
            </div>
            <div class="controls">
              <button class="gear" id="gear" title="Farbe anpassen" aria-label="Farbe anpassen">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
              </button>
              <button class="switch" id="sw" role="switch" aria-label="Ein/Aus">
                <span></span>
              </button>
            </div>
          </div>

          <div class="hero">
            <div class="label">Momentanverbrauch</div>
            <div class="value" id="power">–</div>
            <div class="bar"><i id="bar"></i></div>
          </div>

          <div class="meter">
            <button class="meter-top" id="meterTop">
              <div>
                <div class="label">Gesamtverbrauch</div>
                <div class="meter-val" id="energy">–</div>
                <div class="cost" id="cost">–</div>
              </div>
              <div class="chev" id="chev">▾</div>
            </button>
            <div class="detail" id="detail">
              <div class="cell"><div class="k">Tag</div><div class="v" id="d-day">–</div><div class="c" id="c-day">–</div></div>
              <div class="cell"><div class="k">Woche</div><div class="v" id="d-week">–</div><div class="c" id="c-week">–</div></div>
              <div class="cell"><div class="k">Monat</div><div class="v" id="d-month">–</div><div class="c" id="c-month">–</div></div>
              <div class="cell"><div class="k">Jahr</div><div class="v" id="d-year">–</div><div class="c" id="c-year">–</div></div>
            </div>
          </div>

          <div class="panel" id="panel">
            <div class="panel-title">Akzentfarbe</div>
            <div class="row">
              <div class="swatches" id="swatches">
                <button class="swatch" data-color="#f97316" style="background:#f97316" title="Orange"></button>
                <button class="swatch" data-color="#10b981" style="background:#10b981" title="Smaragd"></button>
                <button class="swatch" data-color="#3b82f6" style="background:#3b82f6" title="Blau"></button>
                <button class="swatch" data-color="#a855f7" style="background:#a855f7" title="Violett"></button>
              </div>
            </div>
          </div>
        </div>
      </ha-card>
    `;

    const root = this.shadowRoot;
    root.getElementById('gear').addEventListener('click', () => {
      this._gear = !this._gear;
      this._syncPanels();
    });
    root.getElementById('sw').addEventListener('click', () => this._toggleSwitch());
    root.getElementById('meterTop').addEventListener('click', () => {
      this._open = !this._open;
      this._syncPanels();
    });
    root.querySelectorAll('.swatch').forEach((btn) => {
      btn.addEventListener('click', () => {
        this._accent = btn.getAttribute('data-color');
        this._storeAccent(this._accent);
        this._applyAccent();
        this._syncPanels();
      });
    });

    this._applyAccent();
    this._syncPanels();
  }

  _applyAccent() {
    const host = this;
    host.style.setProperty('--meh-accent', this._accent);
    host.style.setProperty('--meh-accent-soft', this._accentSoft(this._accent));
    host.style.setProperty('--meh-accent-border', this._accentBorder(this._accent));
  }

  _syncPanels() {
    const root = this.shadowRoot;
    if (!root) return;
    const gear = root.getElementById('gear');
    const panel = root.getElementById('panel');
    const detail = root.getElementById('detail');
    const chev = root.getElementById('chev');
    if (gear) gear.classList.toggle('active', this._gear);
    if (panel) panel.classList.toggle('open', this._gear);
    if (detail) detail.classList.toggle('open', this._open);
    if (chev) chev.classList.toggle('open', this._open);
    root.querySelectorAll('.swatch').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-color') === this._accent);
    });
  }

  _toggleSwitch() {
    const id = this._config.switch_entity;
    if (!id || !this._hass) return;
    const on = this._isOn();
    this._hass.callService('switch', on ? 'turn_off' : 'turn_on', { entity_id: id });
  }

  _updateState() {
    const root = this.shadowRoot;
    if (!root) return;
    const c = this._config;

    const on = this._isOn();
    const sw = root.getElementById('sw');
    if (sw) sw.classList.toggle('on', on);

    const power = this._num(c.power_entity);
    const powerEl = root.getElementById('power');
    if (powerEl) {
      if (power === null) {
        powerEl.innerHTML = '–';
      } else if (power >= 1001) {
        powerEl.innerHTML = this._fmt(power / 1000, 2) + '<small>kW</small>';
      } else {
        powerEl.innerHTML = this._fmt(power, 0) + '<small>W</small>';
      }
    }

    const bar = root.getElementById('bar');
    if (bar) {
      const pct = power === null ? 0 : Math.max(0, Math.min(100, (power / (c.max_power || 2000)) * 100));
      bar.style.width = pct + '%';
    }

    const energy = this._num(c.energy_entity);
    const energyEl = root.getElementById('energy');
    if (energyEl) {
      energyEl.innerHTML = energy === null ? '–' : this._fmt(energy, 2) + ' <small>kWh</small>';
    }

    const costTotal = this._num(c.cost_total_entity);
    const costEl = root.getElementById('cost');
    if (costEl) {
      const cost = costTotal !== null ? costTotal : (energy !== null ? energy * c.price_per_kwh : null);
      costEl.textContent = cost === null
        ? '–'
        : this._fmt(cost, 2) + ' € · ' + this._fmt(c.price_per_kwh, 2) + ' €/kWh';
    }

    const setCell = (idV, idC, entityId) => {
      const v = this._num(entityId);
      const vEl = root.getElementById(idV);
      const cEl = root.getElementById(idC);
      if (vEl) vEl.textContent = v === null ? '–' : this._fmt(v, 2) + ' kWh';
      if (cEl) cEl.textContent = v === null ? '–' : this._fmt(v * c.price_per_kwh, 2) + ' €';
    };

    setCell('d-day', 'c-day', c.day_entity);
    setCell('d-week', 'c-week', c.week_entity);
    setCell('d-month', 'c-month', c.month_entity);
    setCell('d-year', 'c-year', c.year_entity);
  }
}

class ModernEHeizungCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._config = {};
    this._hass = null;
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  setConfig(config) {
    this._config = config || {};
    this._render();
  }

  _render() {
    if (!this.shadowRoot) return;
    const c = this._config;
    const field = (key, label, value) => `
      <label>
        <span>${label}</span>
        <input data-key="${key}" value="${String(value ?? '')}" />
      </label>
    `;

    this.shadowRoot.innerHTML = `
      <style>
        .wrap { display: grid; gap: 10px; padding: 12px; }
        label { display: grid; gap: 4px; font-size: 0.85rem; }
        input { padding: 8px; border-radius: 8px; border: 1px solid var(--divider-color, #444); background: var(--card-background-color, #1c1c1c); color: var(--primary-text-color, #eee); }
      </style>
      <div class="wrap">
        ${field('title', 'Titel', c.title)}
        ${field('subtitle', 'Untertitel', c.subtitle)}
        ${field('switch_entity', 'Schalter-Entitaet', c.switch_entity)}
        ${field('power_entity', 'Leistung (W)', c.power_entity)}
        ${field('energy_entity', 'Gesamtverbrauch (kWh)', c.energy_entity)}
        ${field('day_entity', 'Tag (kWh)', c.day_entity)}
        ${field('week_entity', 'Woche (kWh)', c.week_entity)}
        ${field('month_entity', 'Monat (kWh)', c.month_entity)}
        ${field('year_entity', 'Jahr (kWh)', c.year_entity)}
        ${field('cost_entity', 'Kosten', c.cost_entity)}
        ${field('cost_total_entity', 'Kosten gesamt', c.cost_total_entity)}
        ${field('price_per_kwh', 'Preis pro kWh', c.price_per_kwh)}
        ${field('accent_color', 'Akzentfarbe', c.accent_color)}
      </div>
    `;

    this.shadowRoot.querySelectorAll('input').forEach((inp) => {
      inp.addEventListener('change', () => {
        const key = inp.getAttribute('data-key');
        const next = Object.assign({}, this._config);
        if (key === 'price_per_kwh') {
          next[key] = Number(inp.value);
        } else {
          next[key] = inp.value;
        }
        this._config = next;
        this.dispatchEvent(new CustomEvent('config-changed', {
          detail: { config: next },
          bubbles: true,
          composed: true
        }));
      });
    });
  }
}

if (!customElements.get('modern-eheizung-card')) {
  customElements.define('modern-eheizung-card', ModernEHeizungCard);
}
if (!customElements.get('modern-eheizung-card-editor')) {
  customElements.define('modern-eheizung-card-editor', ModernEHeizungCardEditor);
}

window.customCards = window.customCards || [];
window.customCards.push({
  type: 'modern-eheizung-card',
  name: 'Modern E-Heizung Card',
  description: 'E-Heizung mit Schalter, Momentanverbrauch, Gesamtzaehler und Kosten',
  preview: true
});
