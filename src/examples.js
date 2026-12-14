import futter from '../assets/futter.webp';
import waerme from '../assets/waerme.webp';
import futterhaus from '../assets/futterhaus.webp';

// Nur die stabilen Namen der Beispiele werden in Entwürfen gespeichert.
export const covers = { futter, waerme, futterhaus };
export const EXFORM = {
  fach: 'Sachunterricht',
  fachfrei: '',
  stufe: 'Grundstufe',
  thema: 'Vögel im Winter',
  dauer: '45',
  anzahl: '7',
  alter: '8–11 Jahre',
  gruppe:
    'Die Kinder mögen Tiere. Sie nutzen Bildkarten, Gebärden oder einen Talker. Kurze Arbeitsphasen und klare Abläufe helfen ihnen.',
  ort: '',
  anlass: '',
  reihe: '',
  tier: 'complex',
};
export const CHIPS = [
  'Nutzt einen Talker',
  'Kommuniziert mit Gebärden',
  'Arbeitet mit Bildsymbolen',
  'Liest einzelne Wörter',
  'Braucht gut erreichbare Materialien',
  'Profitiert von festen Abläufen',
  'Braucht kurze Bewegungspausen',
  'Erkundet durch Tasten',
  'Braucht starke Kontraste',
  'Braucht visuelle Impulse',
  'Eine zweite Lehrkraft ist dabei',
];
export const EXIDEAS = [
  {
    ex: 1,
    sample: 'futter',
    titel: 'Was fressen Vögel im Winter?',
    stundenfrage: 'Was legen wir ins Futterhaus?',
    zugang: 'Sortieren',
    sinne: ['Sehen', 'Tasten', 'Riechen'],
    kurz: 'Die Kinder untersuchen verschiedene Futtersorten und sortieren, was ins Futterhaus darf.',
    ablauf:
      'Die Kinder vergleichen Sonnenblumenkerne, Haferflocken und Bildkarten mit Brot und gesalzenen Snacks. Sie wählen für eine winterliche Futterstelle geeignete Beispiele aus und legen dazu ein Plakat.',
    kern: 'Vogelarten nutzen unterschiedliche Nahrungsquellen. Viele Arten fressen im Winter Sonnenblumenkerne, andere bevorzugen weicheres Futter. Brot und gesalzene Speisen gehören nicht an die Futterstelle.',
    material:
      'Sonnenblumenkerne, Haferflocken, flache Schalen, Lupen, Bildkarten, Sortierfelder und Plakat',
    lebenswelt: 'Die Kinder treffen eine begründete Wahl für eine Futterstelle auf dem Schulhof.',
    diff: {
      basal:
        'Einen geschlossenen Fühlbeutel mit Kernen oder Flocken erkunden und eine Auswahl anzeigen.',
      konkret: 'Schalen auf zwei markierte Felder stellen.',
      anschaulich: 'Futterbilder den Feldern „geeignet“ oder „ungeeignet“ zuordnen.',
      abstrakt: 'Eine Auswahl begründen und erklären, warum Brot nicht ins Futterhaus gehört.',
    },
    stolperstein:
      'Allergien und Verschluckungsrisiken vorab klären. Bei Bedarf ausschließlich verschlossene Behälter oder Bildkarten nutzen.',
    link: [
      'NABU · Tipps zur Vogelfütterung',
      'https://www.nabu.de/aktiv-werden/tieren-helfen/tipps-zur-vogelfuetterung',
    ],
  },
  {
    ex: 1,
    sample: 'waerme',
    titel: 'Wie bleiben Vögel warm?',
    stundenfrage: 'Wie schützen Federn vor Kälte?',
    zugang: 'Experiment',
    sinne: ['Sehen', 'Tasten'],
    kurz: 'Mit einem einfachen Versuch entdecken die Kinder, wie eine Luftschicht vor Kälte schützt.',
    ablauf:
      'Die Kinder vergleichen zwei gleiche Flaschen mit gleich viel handwarmem Wasser. Nur eine trägt eine lockere Hülle aus Watte. Die Gruppe misst am Anfang und nach zehn Minuten die Temperatur und bezieht das Ergebnis auf einen aufgeplusterten Vogel.',
    kern: 'Beim Aufplustern bleibt mehr ruhende Luft zwischen den Federn. Das bremst den Wärmeverlust. Die Hülle im Modell erzeugt selbst keine Wärme und bildet das Gefieder nur vereinfacht ab.',
    material:
      'Zwei identische bruchsichere Flaschen mit Messfühlern, handwarmes Wasser, Wattehülle, Timer, Foto eines aufgeplusterten Rotkehlchens und Skala',
    lebenswelt: 'Ein Vergleich mit der eigenen Winterjacke hilft beim Übertragen des Ergebnisses.',
    diff: {
      basal: 'Die weiche Hülle ertasten und die eigene Wahrnehmung anzeigen.',
      konkret: 'Eine Flasche einhüllen und den Timer starten.',
      anschaulich: 'Messwerte durch farbige Markierungen auf einer Skala vergleichen.',
      abstrakt: 'Erklären, wie die eingeschlossene Luft den Wärmeverlust verlangsamt.',
    },
    stolperstein:
      'Beide Flaschen gleich befüllen und die Temperatur im Wasser messen. Bei unklarem Unterschied das Ergebnis offenlassen und länger beobachten.',
    link: [
      'LBV · Wie kommen Vögel mit Frost und Schnee klar?',
      'https://www.lbv.de/ratgeber/naturwissen/voegel-und-die-kaelte/',
    ],
  },
  {
    ex: 1,
    sample: 'futterhaus',
    titel: 'Wer kommt ans Futterhaus?',
    stundenfrage: 'Welche Vögel sehen wir am Futterhaus?',
    zugang: 'Beobachtung',
    sinne: ['Sehen', 'Hören'],
    kurz: 'Die Kinder beobachten Vögel am Fenster und halten ihre Entdeckungen auf einem Bildbogen fest.',
    ablauf:
      'Die Klasse vergleicht Fotos von Meise, Amsel und Spatz und achtet auf auffällige Merkmale. Für jeden beobachteten Besuch am Futterhaus setzt die Gruppe einen Punkt auf einen Bildbogen.',
    kern: 'Gefiederfarbe, Körperform und Schnabel helfen beim Unterscheiden. Wir zählen Besuche. Derselbe Vogel kann mehrmals kommen.',
    material:
      'Futterstelle im Blickfeld, Fotos, Fernglas, Bildbogen mit Feld „unsicher“, Klebepunkte, kurzes Ersatzvideo',
    lebenswelt: 'Vögel auf dem Schulweg und vor dem eigenen Fenster wiedererkennen.',
    diff: {
      basal: 'Vogelstimmen hören und die Zuwendung zu einem Klang zeigen.',
      konkret: 'Einen Punkt auf die ausgewählte Vogelkarte setzen.',
      anschaulich: 'Das beobachtete Gefieder mit Fotos vergleichen.',
      abstrakt: 'Die Anzahl der Besuche vergleichen und eine Grenze der Zählung nennen.',
    },
    stolperstein:
      'Wenn keine Vögel kommen, ein vorbereitetes Video einsetzen. Unsichere Bestimmungen gesondert markieren.',
    link: [
      'NABU · Vögel am Futterhaus',
      'https://www.nabu.de/natur-und-artenwissen/voegel/vogelwissen-und-verhalten/angsthasen-kaempfer-und-hausbesetzer',
    ],
  },
];

const plans = {
  futter: {
    ziel: 'Die Schüler*innen wählen aus mehreren Beispielen geeignetes Winterfutter aus und zeigen ihre Entscheidung am Plakat.',
    tz: [
      'Zwei Futtersorten durch Betrachten oder Ertasten unterscheiden.',
      'Ein geeignetes und ein ungeeignetes Beispiel den Sortierfeldern zuordnen.',
      'Eine eigene Auswahl über Gegenstand, Bild, Gebärde, Talker oder Sprache mitteilen.',
    ],
    fragen: [
      'Welche Merkmale nutzen die Kinder beim Sortieren?',
      'Wie zeigen die Kinder eine selbstständige Entscheidung, auch ohne Lautsprache?',
    ],
    phasen: [
      [
        'Einstieg',
        'Was findet der Vogel im Schnee?',
        'Am Bild zeigen, wo Nahrung sein könnte.',
        'Kreis',
        'Foto, Bildsymbole',
        'Vorwissen aufgreifen. Wartezeit für den Talker lassen.',
        '',
      ],
      [
        'Erkunden',
        'Was spürst du im Beutel?',
        'Kerne und Flocken betrachten oder ertasten und vergleichen.',
        'Partnerarbeit',
        'Fühlbeutel, Lupe',
        'Die Beutel bleiben geschlossen. Die Kinder wählen den Zugang.',
        'TZ1',
      ],
      [
        'Sortieren',
        'Was darf ins Futterhaus?',
        'Futter und Bildkarten auf zwei Feldern sortieren und die Wahl anzeigen.',
        'Kleingruppen',
        'Schalen, Karten, Felder',
        'Zunächst zwei Möglichkeiten anbieten, dann erweitern.',
        'TZ2',
      ],
      [
        'Sicherung',
        'Wo kleben wir diese Karte hin?',
        'Ein gemeinsames Plakat gestalten und die Zuordnung überprüfen.',
        'Plenum',
        'Plakat, Klettpunkte',
        'Brot und gesalzene Speisen anhand der Karten ausschließen.',
        'TZ2, TZ3',
      ],
      [
        'Abschluss',
        'Was würdest du mitnehmen?',
        'Ein passendes Futter auswählen und die Wahl mitteilen.',
        'Einzelarbeit im Kreis',
        'Talker, Karten',
        'Eigene Entscheidung sichtbar machen.',
        'TZ3',
      ],
    ],
  },
  waerme: {
    ziel: 'Die Schüler*innen vergleichen den Wärmeverlust zweier Flaschen und übertragen die Wirkung der Hülle auf das Gefieder.',
    tz: [
      'Eine Vermutung zur Wirkung der Hülle anzeigen.',
      'Die Messwerte beider Flaschen vergleichen.',
      'Der Luftschicht im Gefieder eine Schutzwirkung zuordnen.',
    ],
    fragen: [
      'Unterscheiden die Kinder Vermutung und Messung?',
      'Welche Hinweise helfen ihnen, zwischen Wärmeerzeugung und Wärmeschutz zu unterscheiden?',
    ],
    phasen: [
      [
        'Einstieg',
        'Was fällt dir an diesem Vogel auf?',
        'Das aufgeplusterte Gefieder beschreiben oder zeigen.',
        'Kreis',
        'Vogelfotos',
        'Den Blick auf die Federstellung lenken.',
        '',
      ],
      [
        'Vermutung',
        'Welche Flasche bleibt länger warm?',
        'Eine Flasche einhüllen und ihre Vermutung mit einem Symbol markieren.',
        'Partnerarbeit',
        'Flaschen, Watte, Symbole',
        'Eine echte Wahl ermöglichen. Die Flaschen unterscheiden sich nur in der Hülle.',
        'TZ1',
      ],
      [
        'Versuch',
        'Wie warm ist das Wasser jetzt? Und nach zehn Minuten?',
        'Startwerte markieren, Timer stellen, in der Wartezeit die Hülle untersuchen und anschließend erneut messen.',
        'Kleingruppen',
        'Messfühler, Timer, Skala',
        'Bei der Messung unterstützen. Auch gleiche Werte dokumentieren.',
        'TZ2',
      ],
      [
        'Vergleich',
        'Wo ist mehr Wärme geblieben?',
        'Beide Messreihen vergleichen und auf die Vermutung zurückkommen.',
        'Plenum',
        'Messskalen, Bildkarten',
        'Bei unklarem Befund länger messen. Kein Ergebnis vorgeben.',
        'TZ2',
      ],
      [
        'Übertragung',
        'Was hält die Luft am Körper?',
        'Am Foto die Federn zeigen und die Hülle mit dem Gefieder vergleichen.',
        'Kreis',
        'Foto, Hülle, Talker',
        'Die Luft bremst den Wärmeverlust. Die Watte steht im Modell für das Gefieder.',
        'TZ3',
      ],
    ],
  },
  futterhaus: {
    ziel: 'Die Schüler*innen erkennen einen Vogel an einem sichtbaren Merkmal und dokumentieren einen Besuch am Futterhaus.',
    tz: [
      'Ein Merkmal am Foto zeigen oder benennen.',
      'Einen beobachteten Vogel einer Bildkarte zuordnen oder die Unsicherheit anzeigen.',
      'Einen Besuch mit einem Klebepunkt dokumentieren und das Ergebnis mitteilen.',
    ],
    fragen: [
      'Wie begründen die Kinder ihre Zuordnung?',
      'Wer konnte tatsächlich selbst beobachten und wer brauchte einen anderen Standort oder ein vergrößertes Bild?',
    ],
    phasen: [
      [
        'Einstieg',
        'Welchen Vogel kennst du schon?',
        'Ein Bild auswählen oder auf einen Vogel reagieren.',
        'Kreis',
        'Fotos, Vogelstimmen',
        'Vertraute Eindrücke als Einstieg nutzen.',
        '',
      ],
      [
        'Merkmale',
        'Wo siehst du Gelb? Wie sieht der Schnabel aus?',
        'Je zwei Fotos vergleichen und ein Merkmal zeigen.',
        'Partnerarbeit',
        'Große Fotos',
        'Bei Bedarf Bildausschnitte gezielt vergrößern.',
        'TZ1',
      ],
      [
        'Beobachtung',
        'Wer landet gerade am Futterhaus?',
        'In kurzen Intervallen beobachten und passende Karten auswählen.',
        'Kleingruppen',
        'Fensterplatz, Bildkarten, Video',
        'Für freie Sicht sorgen. Bei fehlenden Besuchen zum Video wechseln.',
        'TZ2',
      ],
      [
        'Sicherung',
        'Welcher Karte geben wir einen Punkt?',
        'Für jeden Besuch gemeinsam genau einen Punkt setzen.',
        'Plenum',
        'Bildbogen, Punkte',
        'Eine Person markiert pro Runde. „Unsicher“ ist eine zulässige Wahl.',
        'TZ2, TZ3',
      ],
      [
        'Abschluss',
        'Welche Karte hat die meisten Punkte?',
        'Die Punkte vergleichen und die häufigsten Besuche zeigen.',
        'Kreis',
        'Bildbogen, Talker',
        'Besuche und einzelne Vögel unterscheiden.',
        'TZ3',
      ],
    ],
  },
};

export function samplePlan(idea, duration) {
  const plan = plans[idea.sample];
  if (!plan) return {};
  const times = [0, 5, 13, 30, 40, 45].map((n) => Math.round((n * Number(duration)) / 45));
  const teilziele = plan.tz.map((text, i) => ({ id: 'TZ' + (i + 1), text }));
  const phasen = plan.phasen.map(
    ([phase, impuls, aktion, sozialform, medien, ueberlegungen, tz], i) => ({
      von: times[i],
      bis: times[i + 1],
      phase,
      verlauf: `L: „${impuls}“\nS: ${aktion}`,
      sozialform,
      medien,
      ueberlegungen,
      tz,
    }),
  );
  return {
    ziele: `### Stundenziel\n${plan.ziel}\n\n### Teilziele\n${teilziele.map((t) => '- **' + t.id + ':** ' + t.text).join('\n')}\n\n[Übergreifende Kompetenz und Bezug zum Bildungsplan ergänzen]`,
    skizze: { stundenfrage: idea.stundenfrage, stundenziel: plan.ziel, teilziele, phasen },
    refl: plan.fragen.map((q) => '- ' + q).join('\n'),
  };
}
