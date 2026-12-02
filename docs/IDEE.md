# Idee di miglioramento · registro permanente

Questo file è la memoria del lavoro che resta da fare. Ogni idea ha un numero,
uno stato e una verifica: niente si perde fra una sessione e l'altra.

**Regole**

- Si lavora **una idea alla volta**, dalla prima non ancora fatta.
- Un'idea passa a `fatto` solo quando `npm test` è verde e la versione è salita
  (se cambiano testi, interfaccia o contenuti).
- La verifica dice come si controlla che l'idea funzioni davvero: un test, un
  conteggio, un comportamento.
- Il comando `npm run idee` legge questa tabella, controlla che sia coerente e
  stampa la prossima idea da fare.

| # | Idea | Stato | Versione | Verifica |
|---|---|---|---|---|
| 1 | La mia lista di farmaci nella pagina Sicurezza, con le frasi delle schede | fatto | 1.3.46 | `tests/dom-test.cjs` · 24 frasi per «Sedativi» |
| 2 | Le mie note dentro ogni scheda, salvate sul dispositivo e nel backup | fatto | 1.3.47 | `tests/dom-test.cjs` · salvataggio, etichetta, eliminazione |
| 3 | Avviso «tocca la tua lista» nella scheda: le interazioni con i farmaci salvati compaiono in cima | fatto | 1.3.48 | `tests/dom-test.cjs` · nota con lista vuota e con warfarin |
| 4 | Ricerca per bisogno dalla home: «sonno», «digestione», «stress» portano alle piante giuste | fatto | 1.3.50 | `tests/cerca-test.cjs` · ogni bisogno trova almeno una scheda |
| 5 | Confronto affiancato di due piante: sicurezza, parti, raccolta, preparazioni | da fare | — | `tests/dom-test.cjs` · due schede e differenze visibili |
| 6 | Filtro «adatta a me»: gravidanza, allattamento, bambini, età | da fare | — | `tests/verify.cjs` · filtro coerente con i campi sicurezza |
| 7 | Indice alfabetico A–Z dell'erbario, oltre alla griglia | da fare | — | `tests/dom-test.cjs` · 26 lettere, schede raggiungibili |
| 8 | Leggi ad alta voce la scheda della pianta con la voce già presente nell'app | da fare | — | `tests/dom-test.cjs` · pulsante e stato `aria-pressed` |
| 9 | Esporta le schede preferite in un PDF personale, ordinato e stampabile | da fare | — | `tests/verify.cjs` · PDF generato con le sole preferite |
| 10 | Promemoria di raccolta personali: «le mie piante» nel calendario | da fare | — | `tests/dom-test.cjs` · mese con le piante scelte |
| 11 | Note anche sui capitoli del manuale, con lo stesso backup | da fare | — | `tests/dom-test.cjs` · nota di capitolo salva e rilegge |
| 12 | Statistiche personali: giorni di uso, schede lette, punti deboli del quiz | da fare | — | `tests/dom-test.cjs` · numeri calcolati dai dati locali |
| 13 | Glossario collegato: i termini tecnici nelle schede aprono la voce | da fare | — | `tests/dom-test.cjs` · almeno dieci termini collegati |
| 14 | Scheda stampabile A4 ordinata, senza menu e senza aside | da fare | — | `tests/verify.cjs` · regole di stampa presenti |
| 15 | Storico delle versioni nella pagina Versioni, generato dai dati | da fare | — | `tests/verify.cjs` · nessun numero scritto a mano |
| 16 | Controllo automatico dei link esterni nel flusso di verifica | da fare | — | `npm run link` · esito riportato in `npm test` |
| 17 | Promemoria sanitario nelle schede con livello «attenzione» | da fare | — | `tests/verify.cjs` · ogni scheda rossa ha l'avviso |
| 18 | Guida «primo giorno» per chi apre l'app la prima volta | da fare | — | `tests/dom-test.cjs` · tre passi e chiusura ricordata |
