import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType, PageBreak } from 'docx';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function h1(text) {
  return new Paragraph({
    text,
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 400, after: 150 },
  });
}

function h2(text) {
  return new Paragraph({
    text,
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 300, after: 100 },
  });
}

function h3(text) {
  return new Paragraph({
    text,
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 200, after: 80 },
  });
}

function p(text) {
  return new Paragraph({
    children: [new TextRun({ text, size: 24 })],
    spacing: { after: 120 },
  });
}

function bullet(text, bold = false) {
  return new Paragraph({
    children: [new TextRun({ text, size: 24, bold })],
    bullet: { level: 0 },
    spacing: { after: 80 },
  });
}

function subbullet(text) {
  return new Paragraph({
    children: [new TextRun({ text, size: 22, color: '555555' })],
    bullet: { level: 1 },
    spacing: { after: 60 },
  });
}

function code(text) {
  return new Paragraph({
    children: [new TextRun({ text, font: 'Courier New', size: 20, color: '1a1b26' })],
    shading: { type: ShadingType.SOLID, color: 'e8eaf6' },
    spacing: { before: 80, after: 80 },
    indent: { left: 400 },
  });
}

function divider() {
  return new Paragraph({
    border: { bottom: { style: BorderStyle.SINGLE, size: 1, color: 'cccccc' } },
    spacing: { before: 200, after: 200 },
  });
}

function pageBreak() {
  return new Paragraph({ children: [new PageBreak()] });
}

const doc = new Document({
  styles: {
    default: {
      document: { run: { font: 'Calibri', size: 24 } },
    },
    paragraphStyles: [
      {
        id: 'Heading1',
        name: 'Heading 1',
        run: { size: 36, bold: true, color: '1a237e' },
      },
      {
        id: 'Heading2',
        name: 'Heading 2',
        run: { size: 28, bold: true, color: '283593' },
      },
      {
        id: 'Heading3',
        name: 'Heading 3',
        run: { size: 24, bold: true, color: '3949ab' },
      },
    ],
  },
  sections: [{
    children: [

      // ── Titelseite ──────────────────────────────────────────────
      new Paragraph({
        children: [new TextRun({ text: 'typeee', size: 72, bold: true, color: '1a237e' })],
        alignment: AlignmentType.CENTER,
        spacing: { before: 1200, after: 200 },
      }),
      new Paragraph({
        children: [new TextRun({ text: 'Projektdokumentation', size: 36, color: '555555' })],
        alignment: AlignmentType.CENTER,
        spacing: { after: 200 },
      }),
      new Paragraph({
        children: [new TextRun({ text: 'Tipp-Geschwindigkeitstest mit Finger-Analyse, Progress Journal & Jump-and-Run-Spiel', size: 24, color: '777777', italics: true })],
        alignment: AlignmentType.CENTER,
        spacing: { after: 400 },
      }),
      new Paragraph({
        children: [new TextRun({ text: 'Jan Lucas · 2026', size: 22, color: '999999' })],
        alignment: AlignmentType.CENTER,
        spacing: { after: 1200 },
      }),
      divider(),

      // ── Inhaltsverzeichnis (manuell) ────────────────────────────
      h1('Inhaltsverzeichnis'),
      ...[
        '1. Projektübersicht',
        '2. Tech Stack',
        '3. Projektstruktur',
        '4. Datenbank',
        '5. Features',
        '6. Sicherheit',
        '7. Setup & Deployment',
        '8. Git-Workflow',
        '9. Dudu\'s Run (Spiel)',
        '10. Was gelernt wurde',
      ].map(t => p(t)),

      pageBreak(),

      // ── 1. Projektübersicht ─────────────────────────────────────
      h1('1. Projektübersicht'),
      p('typeee ist eine vollständige Web-Applikation für Tipp-Geschwindigkeitstests. Die App misst WPM (Wörter pro Minute) und Genauigkeit, analysiert welche Finger und Tasten Probleme machen, und speichert den Fortschritt des Nutzers über Zeit.'),
      p('Das Projekt wurde von Grund auf neu entwickelt — Backend, Frontend, Datenbank, Auth und Deployment.'),

      h2('Hauptfunktionen'),
      bullet('Tipp-Test mit Live-WPM, Genauigkeit und Timer'),
      bullet('Wörter-Modus und Zeit-Modus (Countdown)'),
      bullet('Optionale Satzzeichen und Zahlen im Text'),
      bullet('Keyboard-Heatmap (grün = gut, rot = fehleranfällig)'),
      bullet('Per-Finger und Per-Taste Analyse'),
      bullet('Progress Journal mit WPM- und Genauigkeits-Charts'),
      bullet('Persönliche Analyse mit automatisch generiertem Text'),
      bullet('Account-System mit E-Mail-Verifizierung'),
      bullet("Dudu's Run — ein Jump-and-Run-Spiel im Browser"),

      pageBreak(),

      // ── 2. Tech Stack ───────────────────────────────────────────
      h1('2. Tech Stack'),

      h2('Backend'),
      bullet('Node.js', true),
      subbullet('JavaScript-Laufzeitumgebung, Version mit ES Modules ("type": "module")'),
      bullet('Express.js', true),
      subbullet('Web-Framework für die REST API'),
      subbullet('Routen: /api/auth (Registrierung, Login, Verifizierung) und /api/tests (Tests, Analyse)'),
      bullet('jsonwebtoken (JWT)', true),
      subbullet('Auth-Token wird in einem httpOnly Cookie gespeichert (7 Tage gültig)'),
      bullet('bcryptjs', true),
      subbullet('Passwörter werden als bcrypt-Hash gespeichert (Cost-Factor: 10)'),
      bullet('dotenv', true),
      subbullet('Umgebungsvariablen aus .env Datei laden'),

      h2('Datenbank'),
      bullet('PostgreSQL', true),
      subbullet('Relationale Datenbank mit 3 Tabellen: users, tests, key_stats'),
      bullet('Neon (Cloud)', true),
      subbullet('Kostenloser PostgreSQL-Dienst in der Cloud — keine lokale Installation nötig'),
      bullet('pg (node-postgres)', true),
      subbullet('Node.js-Treiber für PostgreSQL mit Connection Pool'),

      h2('Frontend'),
      bullet('Vanilla JavaScript (ES Modules)', true),
      subbullet('Kein Framework (kein React, Vue, etc.), kein Build-Step'),
      bullet('Canvas API', true),
      subbullet('Für Keyboard-Heatmap, WPM-Charts und das komplette Spiel'),
      bullet('HTML5 + CSS3', true),
      subbullet('Dark Theme mit CSS Custom Properties (Variablen)'),

      h2('Sicherheit'),
      bullet('Helmet.js — sichere HTTP-Headers'),
      bullet('express-rate-limit — max. 15 Anfragen / 15 Min auf Auth-Routen'),
      bullet('Resend — E-Mail-Versand für Verifizierungscodes'),

      h2('Hosting & Tools'),
      bullet('Render.com — kostenloser Node.js-Hosting-Dienst'),
      bullet('GitHub — Code-Versionierung (github.com/janlucasgit/typeee)'),
      bullet('VS Code — Entwicklungsumgebung'),

      pageBreak(),

      // ── 3. Projektstruktur ──────────────────────────────────────
      h1('3. Projektstruktur'),
      code('typeee/'),
      code('├── db/'),
      code('│   └── schema.sql          # SQL-Schema (Tabellen, Indizes)'),
      code('├── src/'),
      code('│   ├── server.js           # Express-Einstiegspunkt'),
      code('│   ├── db/'),
      code('│   │   ├── pool.js         # PostgreSQL Connection Pool'),
      code('│   │   └── init.js         # DB-Initialisierung + Migration'),
      code('│   ├── middleware/'),
      code('│   │   └── auth.js         # JWT-Middleware'),
      code('│   ├── controllers/'),
      code('│   │   ├── authController.js   # Registrierung, Login, Verifizierung'),
      code('│   │   └── testController.js   # Tests speichern, Analyse, Journal'),
      code('│   └── routes/'),
      code('│       ├── auth.js         # /api/auth/*'),
      code('│       └── tests.js        # /api/tests/*'),
      code('├── public/                 # Frontend (statische Dateien)'),
      code('│   ├── index.html          # Hauptseite (Tipp-Test)'),
      code('│   ├── game.html           # Dudu\'s Run Spiel'),
      code('│   ├── css/'),
      code('│   │   ├── style.css       # Haupt-Stylesheet'),
      code('│   │   └── game.css        # Spiel-Stylesheet'),
      code('│   └── js/'),
      code('│       ├── app.js          # Haupt-App-Logik'),
      code('│       ├── typingEngine.js # Tipp-Test-Logik'),
      code('│       ├── fingerMap.js    # Taste → Finger Mapping'),
      code('│       ├── heatmap.js      # Keyboard-Heatmap'),
      code('│       ├── words.js        # Wortliste + Generator'),
      code('│       ├── api.js          # API-Client'),
      code('│       └── game.js         # Dudu\'s Run Spiel'),
      code('├── .env                    # Umgebungsvariablen (nicht im Git!)'),
      code('├── .env.example            # Vorlage für .env'),
      code('├── .gitignore'),
      code('└── package.json'),

      pageBreak(),

      // ── 4. Datenbank ────────────────────────────────────────────
      h1('4. Datenbank'),

      h2('Tabelle: users'),
      p('Speichert alle registrierten Benutzer.'),
      bullet('id — Primärschlüssel (SERIAL)'),
      bullet('username — Eindeutiger Benutzername (max. 40 Zeichen)'),
      bullet('email — Eindeutige E-Mail-Adresse'),
      bullet('password_hash — bcrypt-Hash des Passworts'),
      bullet('verified — Boolean: E-Mail bestätigt? (Standard: false)'),
      bullet('verify_code — 6-stelliger Verifizierungscode (wird nach Nutzung gelöscht)'),
      bullet('verify_code_expires — Ablaufzeit des Codes (10 Minuten nach Erstellung)'),
      bullet('created_at — Zeitstempel der Registrierung'),

      h2('Tabelle: tests'),
      p('Ein Eintrag pro abgeschlossenem Tipp-Test. Anonyme Tests werden mit user_id = NULL gespeichert.'),
      bullet('id — Primärschlüssel'),
      bullet('user_id — Fremdschlüssel auf users.id (NULL = anonym)'),
      bullet('wpm — Netto-WPM (Fehler abgezogen)'),
      bullet('raw_wpm — Brutto-WPM (alle getippten Zeichen)'),
      bullet('accuracy — Genauigkeit in Prozent'),
      bullet('duration_ms — Testdauer in Millisekunden'),
      bullet('char_count — Anzahl getippter Zeichen'),
      bullet('error_count — Anzahl Fehler'),
      bullet('mode — Testmodus (z.B. "words", "time-30")'),
      bullet('created_at — Zeitstempel'),

      h2('Tabelle: key_stats'),
      p('Pro Tipp-Test werden Statistiken für jede Taste gespeichert. Diese Daten bilden die Grundlage für Heatmap und Finger-Analyse.'),
      bullet('id — Primärschlüssel'),
      bullet('test_id — Fremdschlüssel auf tests.id'),
      bullet('key_char — Das Zeichen (z.B. "a", " ", ",")'),
      bullet('finger — Finger der diese Taste tippt (z.B. "left-index")'),
      bullet('presses — Wie oft diese Taste in diesem Test gedrückt wurde'),
      bullet('errors — Anzahl Fehler auf dieser Taste'),
      bullet('avg_ms — Durchschnittliche Zeit zwischen Tastenanschlägen (in ms)'),

      pageBreak(),

      // ── 5. Features ─────────────────────────────────────────────
      h1('5. Features'),

      h2('5.1 Tipp-Test'),
      p('Der Kern der App. Der Nutzer tippt einen generierten Text und erhält am Ende detaillierte Statistiken.'),
      bullet('Wörter-Modus: 15, 30, 50 oder 100 Wörter'),
      bullet('Zeit-Modus: 15, 30 oder 60 Sekunden Countdown'),
      bullet('Punct-Option: Satzzeichen (.,!?;:) werden eingemischt'),
      bullet('Zahlen-Option: Zufällige Zahlen (0–99) erscheinen im Text'),
      bullet('Tab-Taste: Sofortiger Neustart ohne Maus'),
      bullet('Caps Lock Warnung: Rote Meldung wenn Caps Lock aktiv'),
      bullet('Blinkender Cursor mit CSS-Animation'),
      p('Ergebnis-Panel nach dem Test:'),
      bullet('Net WPM, Raw WPM, Genauigkeit, Zeichen/Fehler'),
      bullet('"🏆 New personal best!" wenn Rekord gebrochen'),
      bullet('WPM-Verlauf der letzten 20 Tests als Mini-Chart'),

      h2('5.2 Account-System'),
      bullet('Registrierung mit Username, E-Mail und Passwort'),
      bullet('Nach Registrierung: 6-stelliger Code per E-Mail (gültig 10 Min)'),
      bullet('Login mit E-Mail oder Username'),
      bullet('Unverified-User sehen oranges "⚠ unverified" Badge'),
      bullet('JWT-Token in httpOnly Cookie (7 Tage gültig)'),

      h2('5.3 Finger-Analyse & Heatmap'),
      p('Nur für eingeloggte und verifizierende User. Aggregiert Daten über alle Tests.'),
      bullet('Keyboard-Heatmap: jede Taste eingefärbt nach Fehlerrate'),
      bullet('Per-Finger Tabelle: Gesamttastenanschläge, Fehlerrate, Durchschnittszeit'),
      bullet('Regel-basierte Verbesserungs-Tipps'),

      h2('5.4 Progress Journal'),
      p('Vollständiger Fortschrittsbericht basierend auf den letzten 50 Tests.'),
      bullet('4 Kennzahlen: Gesamttests, Bestwert, WPM-Trend, Tages-Streak'),
      bullet('WPM-Verlauf: Liniendiagramm (blau) mit Gradient-Fill, Canvas API'),
      bullet('Accuracy-Verlauf: Liniendiagramm (grün)'),
      bullet('Persönliche Analyse: 3 automatisch generierte Textabschnitte'),
      subbullet('Trend-Analyse (besser/schlechter/stagniert) verglichen mit früheren Tests'),
      subbullet('Genauigkeits-Bewertung mit konkreter Empfehlung'),
      subbullet('Schwächster Finger mit problematischen Tasten'),

      pageBreak(),

      // ── 6. Sicherheit ───────────────────────────────────────────
      h1('6. Sicherheit'),

      h2('Helmet.js'),
      p('Setzt automatisch sichere HTTP-Response-Headers:'),
      bullet('Content-Security-Policy'),
      bullet('X-XSS-Protection'),
      bullet('X-Frame-Options (Clickjacking-Schutz)'),
      bullet('HTTP Strict Transport Security (HSTS)'),

      h2('Rate Limiting'),
      p('Alle /api/auth/* Routen sind auf 15 Anfragen pro 15 Minuten begrenzt. Schützt vor Brute-Force-Angriffen auf Login und Registrierung. Bei Überschreitung: HTTP 429 mit Fehlermeldung.'),

      h2('JWT in httpOnly Cookie'),
      p('Der Auth-Token wird in einem httpOnly Cookie gespeichert. Das bedeutet: JavaScript im Browser kann ihn nicht lesen (document.cookie gibt ihn nicht zurück). Schützt vor XSS-basierten Token-Diebstählen.'),

      h2('bcrypt Passwort-Hashing'),
      p('Passwörter werden niemals im Klartext gespeichert. bcrypt mit Cost-Factor 10 erzeugt einen sicheren, nicht umkehrbaren Hash. Selbst bei einem Datenbankeinbruch sind die Passwörter geschützt.'),

      h2('E-Mail-Verifizierung'),
      p('Nach der Registrierung wird ein 6-stelliger numerischer Code per E-Mail geschickt (via Resend API). Der Code ist 10 Minuten gültig. Nach erfolgreicher Verifizierung wird der Code aus der Datenbank gelöscht. User können einen neuen Code anfordern.'),

      h2('.env Datei'),
      p('Sensible Konfigurationswerte stehen in der .env Datei und sind in .gitignore eingetragen — sie werden niemals in Git eingecheckt oder auf GitHub hochgeladen.'),
      bullet('DATABASE_URL — PostgreSQL Connection String mit Passwort'),
      bullet('JWT_SECRET — 64-Zeichen zufälliger String für Token-Signierung'),
      bullet('RESEND_API_KEY — API-Schlüssel für E-Mail-Versand'),

      pageBreak(),

      // ── 7. Setup & Deployment ───────────────────────────────────
      h1('7. Setup & Deployment'),

      h2('Lokales Setup'),
      p('Schritt 1: Dependencies installieren'),
      code('npm install'),
      p('Schritt 2: .env Datei erstellen und ausfüllen'),
      code('# .env'),
      code('PORT=3000'),
      code('DATABASE_URL=postgresql://user:pass@host/db?sslmode=require'),
      code('JWT_SECRET=langer_zufaelliger_string_64_zeichen'),
      code('JWT_EXPIRES_IN=7d'),
      code('RESEND_API_KEY=re_dein_api_key'),
      code('NODE_ENV=development'),
      p('Schritt 3: Datenbank-Tabellen erstellen'),
      code('npm run db:init'),
      p('Schritt 4: Entwicklungsserver starten'),
      code('npm run dev'),
      p('App läuft unter http://localhost:3000'),

      h2('Cloud-Dienste'),
      bullet('Neon (neon.tech) — kostenlose PostgreSQL Datenbank, Connection String kopieren'),
      bullet('Resend (resend.com) — kostenloser E-Mail-Dienst, API Key erstellen'),
      bullet('GitHub — Repository erstellen und Code pushen'),

      h2('Render.com Deployment'),
      bullet('Neuer Web Service → GitHub Repository verbinden'),
      bullet('Build Command: npm install'),
      bullet('Start Command: npm start'),
      bullet('Environment Variables setzen: DATABASE_URL, JWT_SECRET, RESEND_API_KEY, NODE_ENV=production'),
      bullet('Nach Klick auf "Create" deployed Render automatisch'),
      bullet('Bei jedem weiteren git push wird automatisch neu deployed'),

      pageBreak(),

      // ── 8. Git-Workflow ─────────────────────────────────────────
      h1('8. Git-Workflow'),
      p('Das Projekt wird mit Git versioniert und auf GitHub gespeichert. Der Workflow ist einfach:'),

      h2('Standard-Workflow'),
      code('# 1. Änderungen machen (Code schreiben)'),
      code(''),
      code('# 2. Status prüfen'),
      code('git status'),
      code(''),
      code('# 3. Dateien zur Staging-Area hinzufügen'),
      code('git add .'),
      code(''),
      code('# 4. Commit erstellen'),
      code('git commit -m "kurze Beschreibung der Änderung"'),
      code(''),
      code('# 5. Auf GitHub pushen'),
      code('git push'),
      code(''),
      code('# → Render erkennt den Push und deployed automatisch'),

      h2('Wichtige Hinweise'),
      bullet('.env ist in .gitignore — Passwörter landen nie auf GitHub'),
      bullet('node_modules ist in .gitignore — wird aus package.json neu installiert'),
      bullet('Commits sollten klein und häufig sein, mit klarer Beschreibung'),

      pageBreak(),

      // ── 9. Dudu's Run ───────────────────────────────────────────
      h1("9. Dudu's Run (Spiel)"),
      p("Dudu's Run ist ein vollständiges Jump-and-Run-Spiel das komplett im Browser mit der Canvas API läuft. Es ist über den Footer-Link der Hauptseite erreichbar (/game.html)."),

      h2('Spielmechanik'),
      bullet('Dudu (ein blauer Blob) rennt automatisch von links nach rechts'),
      bullet('Hindernisse (orangene/rote Spitzen) kommen von rechts'),
      bullet('Über jedem Hindernis erscheint ein Wort in einer Sprechblase'),
      bullet('Spieler tippt das Wort → Dudu springt wenn das letzte Zeichen getippt ist'),
      bullet('Falscher Buchstabe → das Wort resettet sich, von vorne anfangen'),
      bullet('3 Leben (Herzen) — bei Kollision verliert man ein Leben'),
      bullet('Nach 3 Kollisionen: Game Over mit Score-Anzeige'),

      h2('Schwierigkeitsanstieg'),
      bullet('Score 0–5: Wörter mit 2 Zeichen (go, up, hi)'),
      bullet('Score 5–12: Wörter mit 3 Zeichen (cat, dog, run)'),
      bullet('Score 12–25: Wörter mit 4 Zeichen (jump, type, fast)'),
      bullet('Score 25–40: Wörter mit 5 Zeichen (quick, speed)'),
      bullet('Score 40+: Voller Wortschatz inkl. 6-Zeichen-Wörter'),
      bullet('Spielgeschwindigkeit steigt alle 8 Punkte um 0.4 Einheiten'),

      h2('Technische Umsetzung'),
      bullet('Canvas API — gesamtes Spiel wird per requestAnimationFrame gezeichnet'),
      bullet('Dudu hat Squish/Stretch-Animation beim Springen und Landen'),
      bullet('Partikeleffekte bei Sprung (blau) und Treffer (rot)'),
      bullet('Blinkende Sterne im Hintergrund mit Sinus-Funktion'),
      bullet('Animierte Laufbeine mit Sinus-basierter Schwingung'),
      bullet('Highscore wird in localStorage gespeichert — kein Account nötig'),
      bullet('Hitbox-basierte Kollisionserkennung (Rechteck-Überschneidung)'),

      pageBreak(),

      // ── 10. Learnings ───────────────────────────────────────────
      h1('10. Was gelernt wurde'),

      h2('Full-Stack Entwicklung'),
      p('Das Projekt zeigt wie alle Schichten einer Web-App zusammenarbeiten: vom Datenbankschema über die REST API bis zum Frontend. Jede Änderung an einer Schicht kann andere Schichten beeinflussen.'),

      h2('Git & GitHub'),
      p('Versionskontrolle ist unverzichtbar. Durch regelmäßige Commits kann man jederzeit zu einem früheren Stand zurück. GitHub dient als Backup und gleichzeitig als Deployment-Trigger für Render.'),

      h2('Cloud-Services kombinieren'),
      p('Neon (Datenbank), Render (Server), Resend (E-Mail) und GitHub (Code) — alle kostenlos, alle miteinander verbunden. Das ist ein typischer moderner Deployment-Stack.'),

      h2('Canvas API'),
      p('Die Canvas API ermöglicht es, komplexe grafische Elemente direkt im Browser zu zeichnen: von der Keyboard-Heatmap über WPM-Charts mit Gradient bis zum vollständigen Jump-and-Run-Spiel mit Animationen.'),

      h2('Web-Sicherheit'),
      p('Sicherheit muss von Anfang an mitgedacht werden: Passwörter hashen, Tokens sicher speichern, Brute-Force verhindern, E-Mails verifizieren. Diese Maßnahmen schützen sowohl die App als auch die Nutzer.'),

      h2('Deployment'),
      p('Eine App lokal zum Laufen zu bringen ist ein Schritt — sie öffentlich im Internet verfügbar zu machen ein anderer. Render macht das mit automatischem Deployment aus GitHub sehr einfach.'),

      divider(),

      new Paragraph({
        children: [new TextRun({ text: 'typeee — Projektdokumentation · Jan Lucas · 2026', size: 18, color: '999999', italics: true })],
        alignment: AlignmentType.CENTER,
        spacing: { before: 400 },
      }),

    ],
  }],
});

const out = path.join(__dirname, 'typeee-dokumentation.docx');
const buffer = await Packer.toBuffer(doc);
fs.writeFileSync(out, buffer);
console.log('✓ typeee-dokumentation.docx erstellt!');
