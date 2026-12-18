# Modern E-Heizung Card

Eine eigenständige Home-Assistant-Custom-Card für eine E-Heizung (Steckdose) im einheitlichen Design-System der *Modern*-Kartenreihe.

![Modern E-Heizung Card hell](modern-eheizung-hell.png)

![Modern E-Heizung Card dunkel](modern-eheizung-dunkel.png)

## Funktionen

- **Ein/Aus-Schalter:** Steuert die Steckdose direkt aus der Karte (`switch.turn_on` / `switch.turn_off`).
- **Momentanverbrauch:** Unter 1000 W in Watt, ab 1001 W in Kilowatt.
- **Gesamtverbrauch:** Eigener Zähler mit 2 Kommastellen in kWh inklusive Kosten (Standard 0,27 €/kWh).
- **Aufklappbare Details:** Klick auf den Zähler zeigt Tag, Woche, Monat und Jahr – jeweils mit kWh und Kosten.
- **Icon-Badge & Ambient-Glow:** 42×42 px Badge oben links, weicher Farb-Glow in der Akzentfarbe.
- **Akzentfarbe im Zahnrad-Menü:** Vier Swatches (Orange, Smaragd, Blau, Violett), verborgen hinter dem Zahnrad.
- **Keine Abhängigkeiten:** Reines Web Component (Shadow DOM), Dark- & Light-Mode über Home-Assistant-Theme-Variablen.
- **Visueller UI-Editor:** Alle Entitäten, Titel und Preise lassen sich direkt in der Oberfläche einstellen.

## Installation

### Über HACS (Empfohlen)
1. Öffne **HACS** → **Drei-Punkte-Menü** → **Benutzerdefinierte Repositories**.
2. URL: `https://github.com/timo-reuter/modern-eheizung-card`
3. Kategorie: **Dashboard** → **Hinzufügen** → Installieren → Browser neu laden.

### Manuell
1. Kopiere `modern-eheizung-card.js` nach `/config/www/modern-eheizung-card.js`.
2. Registriere die Ressource unter **Einstellungen → Dashboards → Ressourcen**:
   - **URL:** `/local/modern-eheizung-card.js?v=1.0`
   - **Typ:** `JavaScript-Modul`
3. Dashboard hart neu laden (`Strg + F5` bzw. `Cmd + Shift + R`).

## Konfiguration

```yaml
type: custom:modern-eheizung-card
title: "E-Heizung"
subtitle: "Heizung Kinderzimmer"
switch_entity: switch.steckdose_3_steckdose
power_entity: sensor.steckdose_3_leistung
energy_entity: sensor.steckdose_3_energie_gesamt
day_entity: sensor.steckdosen_heizung_kinderzimmer_tagesverbrauch
week_entity: sensor.steckdosen_heizung_kinderzimmer_wochenverbrauch
month_entity: sensor.steckdosen_heizung_kinderzimmer_monatsverbrauch
year_entity: sensor.steckdosen_heizung_kinderzimmer_jahresverbrauch
cost_entity: sensor.heizung_kinderzimmer_kosten
cost_total_entity: sensor.heizung_kinderzimmer_kosten_gesamt
price_per_kwh: 0.27
accent_color: "#f97316"
```

## Lizenz

MIT – siehe [LICENSE](LICENSE).
