# Entwurfswerkstatt

Die [index.html](./index.html) lässt sich direkt im Browser öffnen und als einzelne Datei weitergeben. Schriften, Bilder, Beispielstunden und Word-Export sind eingebaut. Für die manuelle Planung ist keine Internetverbindung erforderlich.

## In zwei Minuten ausprobieren

1. **Eine Vorlage öffnen.** Wähle zum Beispiel bei „Wie bleiben Vögel warm?“ den Button **Ausarbeiten**. Das legt einen neuen Entwurf ohne KI-Anfrage an. Über **Zur Skizze** gelangst du zu den fünf Phasen. Unter **Bearbeiten** kannst du Zeiten, Teilziele und Hilfen anpassen. Die Vorlagen berücksichtigen die gewählten 45, 60 oder 90 Minuten.
2. **Eine eigene Stunde planen.** Wähle **Leeren** und beschreibe Fach, Lerngruppe und Thema. Auf dem Handy öffnet **Anpassen** die Felder. Unter **Weitere Angaben** kannst du die Stunde in die Reihe einordnen. Über **Eigene Idee** beginnst du mit leeren Abschnitten. Jeder lässt sich von Hand schreiben.
3. **Ziele prüfen.** Notiere zum Beispiel unter „2.4“ die Zeile `- **TZ1:** Die Kinder zeigen auf das passende Bild.` und ordne `TZ1` in der Skizze einer Phase zu. **Entwurf prüfen** führt dich zu offenen Stellen. Die Prüfung umfasst u. a. Zeitlücken, Überschneidungen, Teilzielnummern und unterschiedliche Formulierungen bei klar gekennzeichneten Zielen.
4. **Mitnehmen.** **Nur Skizze drucken** erzeugt den Ablaufplan im Querformat. **Word-Datei**, **Drucken** und **Kopieren** übernehmen die ausgefüllten Abschnitte. Notizen bleiben aus dem Export heraus. Eine ausgefüllte Reflexion nach der Stunde ersetzt im Export die vorbereitenden Beobachtungsfragen.

Die Beispiele sind Ausgangspunkte. Prüfe für deine Lerngruppe, woran du den Lernfortschritt konkret erkennen kannst, auch ohne Lautsprache. Verfolge beispielsweise, ob ein Kind ein passendes Bild nach einer offenen Frage, nach einem Hinweis oder nach einem Modell auswählt. Notiere die beobachtete Unterstützung.

Die Gliederung orientiert sich an der Didaktischen Rekonstruktion. Gleiche sie mit den Vorgaben des Seminars ab. Hilfreich sind der [ISP-Leitfaden der PH Ludwigsburg](https://www.ph-ludwigsburg.de/fileadmin/phlb/hochschule/fakultaet3/sonderpaed-foerderschwerpunkte/fsp-geist/Download_Dateien/ISP_Leitfaden_Stand_Juli_2025-2.pdf#page=2) und der [Bildungsplan für den Förderschwerpunkt Geistige Entwicklung in Baden-Württemberg](https://bildungsplaene-bw.de/25862154). Prüfe auch die Vorgaben zur Kennzeichnung der KI-Nutzung. Unter **Literatur** findest du Recherchehinweise. Ins Literaturverzeichnis kommen nur deine eigenen Einträge.

## Speicherort und KI

- **Lokale Datei und statische Website.** Entwürfe, Notizen und gemerkte Ideen liegen im Speicher des verwendeten Browsers. Für vorhandene Entwürfe die gleiche Adresse bzw. denselben Dateipfad und dasselbe Browserprofil verwenden. Die überarbeitete App liest das bisherige Format `uew.v1`. Browserdaten können verloren gehen. Speichere wichtige Arbeiten zusätzlich als Word-Datei. Verwende nur anonymisierte Angaben zur Lerngruppe.
- **Optionale KI.** Über **KI einrichten** kannst du einen eigenen Anthropic-API-Schlüssel prüfen. Neue Schlüssel bleiben nur bis zum Neuladen oder Schließen der Seite im Arbeitsspeicher. Ein früher im Browser gespeicherter Schlüssel wird erst nach manueller Prüfung verwendet und kann über **Entfernen** gelöscht werden. Hinterlege niemals einen Schlüssel im Quellcode.
- **Kosten und Daten.** Die Datei verbindet sich bei KI-Nutzung direkt mit Anthropic. „Ideen finden“ und die KI-Schreibfunktionen können kostenpflichtige Antworten auslösen. Eine vollständige Ausarbeitung umfasst mehrere Anfragen. Die lokale Kostenschätzung ist unverbindlich. Es gelten die [Preise von Anthropic](https://platform.claude.com/docs/en/models/pricing). Die Anfragen enthalten Stundenangaben und die benötigten Texte. Deckblatt und Literaturverzeichnis bleiben außen vor. Nur für die Reflexion nach der Stunde werden die Notizen an das Modell gegeben.
- **Überarbeiten.** Bei einem Abbruch oder einer unvollständigen Textantwort bleibt die bisherige Fassung erhalten. Die letzte KI-Überarbeitung lässt sich im geöffneten Abschnitt zurücknehmen, bis du ihn manuell änderst, den Entwurf wechselst oder die Seite neu lädst.
- **Einbettung in Claude.** Wenn die ursprüngliche Host-Integration über `window.claude` verfügbar ist, kann der Host die KI, Downloads und die Kontosynchronisierung bereitstellen. Die Synchronisierung umfasst dann den gesamten Entwurf einschließlich Deckblatt und Notizen.

## Entwicklung

Bearbeite die Dateien unter [src](./src). [scripts/build.mjs](./scripts/build.mjs) erzeugt daraus die eigenständig nutzbare `index.html` im Projektordner. Die Bilder samt Prompts sind [hier dokumentiert](./assets/illustrationen.md). Die Lizenzen der eingebetteten Schriften und Bibliotheken stehen am Ende der erzeugten HTML-Datei.

```sh
npm ci
npm run build
npm test
```

Getestet mit Node.js 24. Unter Windows startet Playwright standardmäßig das lokal installierte Chrome. Für Edge in PowerShell `$env:BROWSER_CHANNEL = 'msedge'` vor dem Test setzen. Auf anderen Plattformen lässt sich der standardmäßig verwendete Chromium mit `npx playwright install chromium` installieren. `npm run format` formatiert Quellcode und Tests.

Die Browsertests öffnen die gebaute Datei, simulieren KI-Antworten und blockieren externe HTTP-Anfragen. Sie prüfen unter anderem alte Speicherdaten, Ausfälle, Bearbeitung, responsive Ansichten, Barrierefreiheit mit axe, Word-Dateien und A4-Ausgabe. Für die Tests ist kein API-Schlüssel erforderlich.
