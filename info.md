# Modern E-Heizung Card

Eine moderne Home-Assistant-Custom-Card für eine E-Heizung mit **Ein/Aus-Schalter**, **Momentanverbrauch**, **Gesamtzähler** und **Kosten** – im einheitlichen Design-System der *Modern*-Kartenreihe.

![Modern E-Heizung Card](https://raw.githubusercontent.com/timo-reuter/modern-eheizung-card/main/modern-eheizung-hell.png)

## Highlights

- **Ein/Aus-Schalter:** Steckdose direkt aus der Karte schalten.
- **Momentanverbrauch:** Unter 1000 W in Watt, ab 1001 W in Kilowatt.
- **Gesamtverbrauch mit Kosten:** 2 Kommastellen kWh, Kosten mit 0,27 €/kWh.
- **Aufklappbare Details:** Tag, Woche, Monat und Jahr – jeweils mit kWh und Kosten.
- **Akzentfarbe im Zahnrad-Menü:** Vier Swatches, verborgen hinter dem Zahnrad.
- **Dark- & Light-Mode + UI-Editor:** Vollständig an Home-Assistant-Themes angepasst, ohne externe Abhängigkeiten.

## Beispiel-Konfiguration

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
