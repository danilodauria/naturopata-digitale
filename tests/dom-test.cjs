#!/usr/bin/env node
/* Test di rendering e interazione con jsdom. */
"use strict";

const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");

const root = path.join(__dirname, "..");
let html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const scripts = [];
html = html.replace(/<script\s+src="([^"]+)"\s*><\/script>/g, (m, src) => {
  scripts.push(fs.readFileSync(path.join(root, src), "utf8"));
  return "";
});
html = html.replace("</body>", "<script>\n" + scripts.join("\n;\n") + "\n</script></body>");

const errors = [];
const vc = new VirtualConsole();
vc.on("jsdomError", (e) => {
  if (/Not implemented/.test(e.message)) return;
  errors.push(e.message);
});
vc.on("error", (m) => errors.push(String(m)));

const dom = new JSDOM(html, {
  url: "http://localhost/",
  runScripts: "dangerously",
  pretendToBeVisual: true,
  virtualConsole: vc,
  beforeParse(window) {
    window.scrollTo = () => {};
    window.print = () => {};
    window.confirm = () => true;
    window.alert = () => {};
    window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  }
});

const win = dom.window;
const doc = win.document;
let failures = 0;
let total = 0;

function ok(cond, msg) {
  total++;
  if (!cond) { failures++; console.error("✗ " + msg); }
}
function tick(ms) { return new Promise((r) => setTimeout(r, ms || 30)); }
async function go(hash) {
  win.location.hash = hash;
  await tick(70);
}

(async () => {
  // Home
  ok(!!doc.querySelector(".hero"), "home: hero presente");
  ok(/sapere/i.test(doc.querySelector(".hero h1").textContent), "home: titolo");
  ok(doc.querySelectorAll(".feature").length === 8, "home: 8 percorsi");
  ok(!!doc.querySelector(".today-card"), "home: pianta del giorno");
  ok(doc.querySelector(".site-footer").textContent.indexOf("Danilo") !== -1, "footer: autore");
  ok(doc.querySelectorAll('footer a[href="come-installare.html"]').length === 1, "footer: link a Come si installa");
  ok(doc.querySelectorAll('#moreMenu a[href="versioni.html"]').length === 1, "menu Altro: Versioni e novità");
  ok(doc.querySelectorAll('#moreMenu a[href="scheda-rapida.html"]').length === 1, "menu Altro: Scheda rapida");

  // La home non ripete i percorsi; il menu si chiude a tastiera restituendo il fuoco
  ok(doc.querySelectorAll(".info-card").length === 5, "home: cinque percorsi dei saperi antichi, senza doppioni");
  const apriAltro = doc.getElementById("moreBtn");
  apriAltro.click();
  ok(!doc.getElementById("moreMenu").hidden, "menu Altro: si apre");
  doc.dispatchEvent(new win.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  ok(doc.getElementById("moreMenu").hidden, "menu Altro: Esc chiude il menu");
  ok(doc.activeElement === apriAltro, "menu Altro: Esc riporta il fuoco al pulsante");

  // Barra di stato e benvenuto di Neura
  await tick(90);
  ok(!!doc.getElementById("statusBar"), "barra di stato: presente");
  ["statusBack", "statusMode", "statusOs", "statusMic", "statusStop", "statusHelp"].forEach((id) => ok(!!doc.getElementById(id), "barra di stato: " + id));
  ok(/Nel browser/.test(doc.getElementById("statusModeText").textContent), "barra di stato: modalità browser");
  ok(/pronta/i.test(doc.getElementById("statusAiText").textContent), "barra di stato: Neura locale pronta");
  ok(/Windows|macOS|Linux|Sistema/.test(doc.getElementById("statusOsText").textContent), "barra di stato: sistema riconosciuto");
  const helpChip = doc.getElementById("statusHelp");
  helpChip.click();
  await tick(40);
  ok(!doc.getElementById("statusPanel").hidden && /112/.test(doc.getElementById("statusPanel").textContent), "barra di stato: Aiuto subito con il 112");
  const linkNumeri = Array.prototype.slice.call(doc.getElementById("statusPanel").querySelectorAll("a")).filter(function (a) { return /Numeri e cosa fare/.test(a.textContent); })[0];
  ok(!!linkNumeri && linkNumeri.getAttribute("href") === "#/sicurezza#numeri", "pannello Aiuto: «Numeri e cosa fare» porta ai numeri utili");
  helpChip.click();
  await tick(20);
  ok(doc.getElementById("statusPanel").hidden, "barra di stato: il pannello si chiude");
  const osChip = doc.getElementById("statusOs");
  osChip.click();
  await tick(40);
  const pannelloSistema = doc.getElementById("statusPanel");
  ok(!pannelloSistema.hidden && /Installazione passo per passo/.test(pannelloSistema.textContent), "pannello Sistema: i passaggi di installazione sono nel pannello");
  ok(pannelloSistema.querySelectorAll(".status-steps li").length >= 3, "pannello Sistema: elenco numerato dei passaggi");
  const linkVoce = Array.prototype.slice.call(pannelloSistema.querySelectorAll("a")).filter(function (a) { return /Scegliere la voce/.test(a.textContent); })[0];
  ok(!!linkVoce && linkVoce.getAttribute("href") === "#/neura#voce", "pannello Sistema: «Scegliere la voce» porta alla sezione Voce");
  osChip.click();
  await tick(20);
  ok(!!doc.querySelector(".welcome-panel"), "benvenuto: scheda di Neura presente");
  ok(doc.querySelectorAll(".welcome-actions [data-welcome]").length === 3, "benvenuto: tre azioni");
  doc.querySelector('[data-welcome="hide"]').click();
  await tick(260);
  ok(!doc.querySelector(".welcome-panel"), "benvenuto: chiuso con «Non mostrarmelo più»");
  ok(!!win.localStorage.getItem("naturopata-digitale:v1:welcome-nascosto"), "benvenuto: preferenza salvata");

  // Voce: pannello nella scheda Neura e altoparlante in intestazione
  await go("#/neura");
  ok(!!doc.getElementById("voiceSelect"), "voce: elenco delle voci del dispositivo");
  ok(/Automatica/.test(doc.getElementById("voiceSelect").textContent), "voce: opzione automatica");
  ok(doc.getElementById("voiceRitmo").min === "0.7" && doc.getElementById("voiceRitmo").max === "1.4", "voce: velocità da 0,7 a 1,4");
  ok(doc.getElementById("voiceRitmoValore").textContent === "100%", "voce: velocità mostrata in percentuale");
  ok(/Voci lette dal sistema/.test(doc.getElementById("voiceNote").textContent), "voce: conteggio delle voci");
  doc.getElementById("voiceRileggi").click();
  await tick(30);
  ok(!!doc.getElementById("voiceRileggi"), "voce: rileggi l'elenco");
  ok(!!doc.getElementById("neuraStop"), "voce: Stop nella chat");
  const altoparlante = doc.getElementById("voiceBtn");
  ok(!!altoparlante, "voce: altoparlante nell'intestazione");
  altoparlante.click();
  await tick(20);
  ok(altoparlante.getAttribute("aria-pressed") === "true", "voce: l'altoparlante attiva la lettura");
  altoparlante.click();
  await tick(20);
  ok(altoparlante.getAttribute("aria-pressed") === "false", "voce: l'altoparlante la disattiva");

  // Erbario
  await go("#/erbario");
  ok(doc.querySelectorAll(".plant-card").length === 70, "erbario: 70 schede");
  const input = doc.querySelector("#plantSearch");
  input.value = "malva selvatica";
  input.dispatchEvent(new win.Event("input", { bubbles: true }));
  await tick(20);
  ok(doc.querySelectorAll(".plant-card").length === 1, "erbario: ricerca malva selvatica");
  ok(/1 scheda/.test(doc.querySelector("#plantCount").textContent), "erbario: contatore ricerca");
  input.value = "zzzzz";
  input.dispatchEvent(new win.Event("input", { bubbles: true }));
  await tick(20);
  ok(!!doc.querySelector(".empty-state"), "erbario: stato vuoto");
  doc.querySelector("[data-reset-filters]").click();
  await tick(60);
  ok(doc.querySelectorAll(".plant-card").length === 70, "erbario: reset filtri");
  doc.dispatchEvent(new win.KeyboardEvent("keydown", { key: "/", bubbles: true }));
  ok(doc.activeElement && doc.activeElement.id === "plantSearch", "erbario: il tasto / porta il cursore nella ricerca");

  // Il pulsante quiz sta su ogni card: apre il quiz senza passare dalla scheda.
  const quizDalleCard = doc.querySelectorAll(".plant-card .plant-card-quiz");
  ok(quizDalleCard.length === 70, "erbario: 70 pulsanti quiz nelle card");
  const primoQuiz = quizDalleCard[0].getAttribute("href");
  ok(/^#\/quiz\/pianta\//.test(primoQuiz), "erbario: il pulsante quiz punta alla rotta della pianta");
  await go(primoQuiz);
  ok(/Domanda 1 di 5/.test((doc.querySelector(".quiz-counter") || {}).textContent || ""), "erbario: il pulsante apre il quiz della pianta");
  win.NP.app.state.quiz = null;
  await tick(20);

  // Dettaglio pianta
  await go("#/pianta/camomilla");
  ok(doc.querySelector("h1").textContent.indexOf("Camomilla") !== -1, "pianta: titolo");
  ok(!!doc.querySelector(".safety-box"), "pianta: box sicurezza");
  ok(doc.querySelectorAll(".prep").length >= 2, "pianta: preparazioni");
  const fav = doc.querySelector("[data-fav]");
  fav.click();
  ok(win.NP.app.state.favs.has("camomilla"), "pianta: preferito salvato");
  ok(/Nei preferiti/.test(fav.textContent), "pianta: stato preferito");
  fav.click();
  ok(!win.NP.app.state.favs.has("camomilla"), "pianta: preferito rimosso");

  // Le mie note: una per scheda, salvate sul dispositivo e riconoscibili nell'erbario.
  const nota = doc.querySelector("#notaTesto");
  ok(!!nota && !!doc.querySelector("#miaNota"), "pianta: spazio per le mie note");
  ok(!!doc.querySelector("#miaNota label[for='notaTesto']"), "pianta: la nota ha un'etichetta per il lettore di schermo");
  nota.value = "Provata in tisana, due grammi la sera.";
  doc.querySelector("[data-nota-salva]").click();
  await tick(20);
  ok(win.NP.app.state.notes.camomilla === "Provata in tisana, due grammi la sera.", "nota: salvata nello stato");
  ok(/Provata in tisana/.test(win.localStorage.getItem("naturopata-digitale:v1:notes") || ""), "nota: salvata nel browser");
  ok(/Nota salvata/.test(doc.querySelector("#notaStato").textContent), "nota: conferma al salvataggio");
  await go("#/erbario");
  const cardCamomilla = doc.querySelector('.plant-card a[href="#/pianta/camomilla"]').closest(".plant-card");
  ok(/✎ Nota/.test(cardCamomilla.textContent), "nota: l'etichetta compare sulla scheda nell'erbario");
  await go("#/pianta/camomilla");
  ok(doc.querySelector("#notaTesto").value.indexOf("Provata in tisana") !== -1, "nota: riaperta la scheda, la nota c'è");
  doc.querySelector("[data-nota-cancella]").click();
  await tick(20);
  ok(!win.NP.app.state.notes.camomilla, "nota: eliminata dallo stato");
  ok(!/camomilla/.test(win.localStorage.getItem("naturopata-digitale:v1:notes") || ""), "nota: eliminata dal browser");
  ok(doc.querySelector("#notaTesto").value === "" && !doc.querySelector("[data-nota-cancella]"), "nota: campo svuotato e pulsante Elimina tolto");
  await go("#/pianta/camomilla");

  // I farmaci salvati in cima alla scheda: senza lista un invito, con la lista le frasi esatte.
  const riquadroVuoto = doc.querySelector("#farmaciScheda");
  ok(!!riquadroVuoto && doc.querySelector(".detail-main").firstElementChild === riquadroVuoto, "pianta: il riquadro dei farmaci è il primo della scheda");
  ok(/Tocca la tua lista/.test(riquadroVuoto.textContent), "pianta: senza farmaci salvati invita a compilare la lista");
  ok(riquadroVuoto.querySelector('a[href="#/sicurezza#mia-lista"]') !== null, "pianta: l'invito porta alla lista dei farmaci");
  win.NP.app.state.drugs = ["warfarin"];
  await go("#/pianta/iperico");
  const riquadro = doc.querySelector("#farmaciScheda");
  ok(!!riquadro && riquadro.classList.contains("ha-interazioni"), "pianta: con warfarin salvato l'avviso segnala le interazioni");
  ok(/Warfarin e anticoagulanti/.test(riquadro.textContent), "pianta: la frase esatta della scheda compare in cima (" + riquadro.textContent.slice(0, 80) + ")");
  ok(/Informazione, non consiglio/.test(riquadro.textContent), "pianta: l'avvertenza accompagna l'avviso");
  await go("#/pianta/camomilla");
  const riquadroSenza = doc.querySelector("#farmaciScheda");
  ok(!riquadroSenza.classList.contains("ha-interazioni") && /Nessuna frase di questa scheda/.test(riquadroSenza.textContent), "pianta: senza corrispondenze lo dice, senza dare un via libera");
  win.NP.app.state.drugs = [];
  await go("#/pianta/camomilla");

  // Manuale e capitolo
  await go("#/manuale");
  ok(doc.querySelectorAll(".chapter-card").length === 18, "manuale: 18 capitoli");
  await go("#/capitolo/cos-e-la-naturopatia");
  ok(/Cos'è la naturopatia/i.test(doc.querySelector("h1").textContent), "capitolo: titolo");
  ok(win.NP.app.state.read.has("cos-e-la-naturopatia"), "capitolo: progresso salvato");

  // Fitoalimurgia
  await go("#/fitoalimurgia");
  ok(doc.querySelectorAll(".rule").length === 8, "fito: 8 regole");
  ok(doc.querySelectorAll(".toxic-card").length === 10, "fito: 10 piante tossiche");
  const edibleCount = win.NP.plants.filter((p) => p.fito && p.fito.commestibile).length;
  ok(doc.querySelectorAll(".data-table tbody tr").length === edibleCount, "fito: " + edibleCount + " piante alimentari");

  // Benessere
  await go("#/benessere");
  ok(doc.querySelectorAll(".wellness-card").length === 8, "benessere: 8 schede");
  await go("#/benessere/sonno");
  ok(/Sonno difficile/i.test(doc.querySelector("h1").textContent), "benessere: dettaglio sonno");
  ok(!!doc.querySelector(".redflags"), "benessere: segnali d'allarme");

  // Calendario
  await go("#/calendario");
  ok(doc.querySelectorAll(".month-tab").length === 12, "calendario: 12 mesi");
  doc.querySelector('.month-tab[data-month="5"]').click();
  await tick(70);
  ok(/mese delle rose/i.test(doc.querySelector(".panel h2").textContent), "calendario: maggio selezionato");

  // Glossario
  await go("#/glossario");
  ok(doc.querySelectorAll(".glossary-item").length === 44, "glossario: 44 voci");
  const gs = doc.querySelector("#glossSearch");
  gs.value = "mucillagine";
  gs.dispatchEvent(new win.Event("input", { bubbles: true }));
  await tick(20);
  ok(/1 termin/.test(doc.querySelector("#glossCount").textContent), "glossario: filtro");

  // Sicurezza
  await go("#/sicurezza");
  ok(doc.querySelectorAll(".toxic-card").length === 10, "sicurezza: piante tossiche");
  const farmaco = doc.querySelector("#farmacoInput");
  ok(!!farmaco, "sicurezza: campo per cercare un farmaco");
  ok(/Informazione, non consiglio/.test(doc.querySelector("#interazioni").textContent), "sicurezza: avvertenza informazione e non consiglio");
  ok(/217 frasi di interazione/.test(doc.querySelector("#farmacoAiuto").textContent), "sicurezza: quanti farmaci sono nell'indice");

  // L'elenco dei farmaci e delle famiglie più citati, sotto il campo.
  const piu = doc.querySelector("#farmacoPiu");
  ok(!!piu, "sicurezza: l'elenco dei più citati sta sotto il campo");
  const vociPiu = piu.querySelectorAll("[data-farmaco]");
  ok(vociPiu.length === win.NP.interazioniPiuCitati.length, "sicurezza: una voce per ogni termine (" + vociPiu.length + ") di " + win.NP.interazioniPiuCitati.length);
  ok(vociPiu[0].getAttribute("data-farmaco") === "Anticoagulanti e antiaggreganti", "sicurezza: in cima gli anticoagulanti");
  ok(vociPiu[0].querySelector(".farmaco-conteggio").textContent === "40", "sicurezza: il numero dice quante schede nominano la voce");
  ok(/40 schede/.test(vociPiu[0].getAttribute("aria-label")), "sicurezza: la voce lo dice anche a chi usa il lettore di schermo");
  vociPiu[2].click();
  await tick(30);
  ok(farmaco.value === "Sedativi" && doc.querySelectorAll(".farmaco-riga").length === 24, "sicurezza: la voce «Sedativi» riempie il campo e mostra 24 frasi (" + doc.querySelectorAll(".farmaco-riga").length + ")");
  ok(/24 frasi in 22 schede/.test(doc.querySelector("#farmacoAiuto").textContent), "sicurezza: il conteggio distingue frasi e schede (" + doc.querySelector("#farmacoAiuto").textContent + ")");
  farmaco.value = "warfarin";
  farmaco.dispatchEvent(new win.Event("input", { bubbles: true }));
  await tick(20);
  ok(doc.querySelectorAll(".farmaco-riga").length === 12, "sicurezza: warfarin trova dodici righe (" + doc.querySelectorAll(".farmaco-riga").length + ")");
  ok(/Warfarin: interazione teorica solo per uso interno/.test(doc.querySelector(".farmaco-riga").textContent), "sicurezza: la frase esatta della scheda");
  ok(/Cautela alta/.test(doc.querySelector(".farmaco-riga").textContent), "sicurezza: il livello di cautela");
  ok(/12 frasi in 12 schede/.test(doc.querySelector("#farmacoAiuto").textContent), "sicurezza: il conteggio dei risultati");
  doc.querySelector('[data-farmaco="Litio"]').click();
  await tick(20);
  ok(farmaco.value === "Litio" && doc.querySelectorAll(".farmaco-riga").length === 7, "sicurezza: il pulsante «Litio» riempie il campo e cerca");
  ok(doc.querySelectorAll(".data-table").length >= 3, "sicurezza: tabelle");
  ok(doc.body.textContent.indexOf("112") !== -1, "sicurezza: numero di emergenza");

  // Quiz
  await go("#/quiz");
  ok(!!doc.querySelector("[data-quiz-start]"), "quiz: configurazione");
  doc.querySelector("#quizCount").value = "10";
  doc.querySelector("[data-quiz-start]").click();
  await tick(30);
  ok(!!win.NP.app.state.quiz, "quiz: stato creato");
  ok(doc.querySelectorAll("[data-opt]").length === 4, "quiz: 4 opzioni");
  for (let i = 0; i < 10; i++) {
    const q = win.NP.app.state.quiz;
    if (!q || q.locked) break;
    const correct = q.items[q.index].r;
    const btn = doc.querySelector('[data-opt="' + correct + '"]');
    if (!btn) break;
    btn.click();
    await tick(15);
    const next = doc.querySelector("[data-next-quiz]");
    if (!next) break;
    next.click();
    await tick(15);
  }
  await tick(40);
  ok(!!doc.querySelector(".result-panel"), "quiz: risultato finale");
  ok(/100%/.test(doc.querySelector(".score-ring").textContent), "quiz: punteggio 100%");
  ok(doc.querySelectorAll(".review-item").length === 0, "quiz: nessun errore");

  // Rientro nel quiz dopo aver risposto: nessun blocco
  doc.querySelector("[data-quiz-reset]").click();
  await tick(30);
  doc.querySelector("#quizCount").value = "10";
  doc.querySelector("[data-quiz-start]").click();
  await tick(30);
  const qz2 = win.NP.app.state.quiz;
  doc.querySelector('[data-opt="' + qz2.items[0].r + '"]').click();
  await tick(20);
  await go("#/manuale");
  await go("#/quiz");
  ok(win.NP.app.state.quiz.locked === false, "quiz: rientro senza blocco");
  ok(doc.querySelectorAll("[data-opt]:not([disabled])").length === 4, "quiz: opzioni di nuovo attive");

  // La risposta corretta non sta sempre nella stessa posizione: si sceglie
  // l'opzione giusta in base a r, e con tutte le domande le posizioni sono varie.
  win.NP.app.state.quiz = null;
  await go("#/erbario");
  await go("#/quiz");
  await tick(20);
  doc.querySelector("#quizCount").value = "999";
  doc.querySelector("[data-quiz-start]").click();
  await tick(40);
  const posizioni = new Set(win.NP.app.state.quiz.items.map((x) => x.r));
  ok(posizioni.size === 4, "quiz: risposta corretta in posizioni diverse (" + [...posizioni].join(",") + ")");
  win.NP.app.state.quiz = null;
  const quit = doc.querySelector("[data-quit-quiz]");
  if (quit) quit.click();
  await tick(30);

  // Quiz di una singola pianta: dalla scheda si arriva a domande solo su di lei,
  // anche quando il quiz generale non la nomina mai.
  await go("#/pianta/withania");
  ok(!!doc.querySelector('a[href="#/quiz/pianta/withania"]'), "pianta: pulsante del quiz della pianta");
  await go("#/quiz/pianta/withania");
  ok(/Domanda 1 di 5/.test(doc.querySelector(".quiz-counter").textContent), "quiz pianta: cinque domande");
  const poolWithania = win.NP.app.views.plantQuestionPool(win.NP.plants.find((x) => x.id === "withania"));
  ok(poolWithania.length === 6, "quiz pianta: il pool unisce scheda e domande generali (" + poolWithania.length + ")");
  ok(poolWithania.some((q) => q.id === "n5"), "quiz pianta: entra la domanda generale che la nomina");

  // Una domanda generale resta nel pool solo se la pianta è protagonista:
  // il nome deve stare nella domanda o nella risposta corretta, non in una
  // spiegazione o in un'opzione sbagliata.
  const normPool = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const parolaPool = (chiavi) => new RegExp("\\b(?:" + chiavi.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")\\b");
  const marginali = [];
  win.NP.plants.forEach((pl) => {
    const chiaviPl = [pl.nome, (pl.latino || "").split(" ")[0]]
      .concat(pl.nomi || []).map(normPool).filter((k) => k.length > 3);
    const re = parolaPool(chiaviPl);
    win.NP.app.views.plantQuestionPool(pl).forEach((q) => {
      if (String(q.id).indexOf("scheda-") === 0) return;
      if (!re.test(normPool([q.q, q.o[q.r]].join(" ")))) marginali.push(pl.id + "/" + q.id);
    });
  });
  ok(marginali.length === 0, "quiz pianta: niente domande con la pianta solo di passaggio (" + marginali.slice(0, 4).join(", ") + ")");
  const poolMenta = win.NP.app.views.plantQuestionPool(win.NP.plants.find((x) => x.id === "menta"));
  ok(poolMenta.length === 6, "quiz pianta: la menta resta a 6 domande (" + poolMenta.length + ")");
  ok(!poolMenta.some((q) => q.id === "e6"), "quiz pianta: «alimentare» non porta dentro una domanda fuori tema");
  ok(/Withania/i.test(doc.querySelector(".quiz-counter").textContent), "quiz pianta: intestazione con il nome");
  ok(doc.querySelectorAll("#quizOptions .option").length === 4, "quiz pianta: quattro opzioni");
  for (let i = 0; i < 5; i++) {
    const qp = win.NP.app.state.quiz;
    doc.querySelector('[data-opt="' + qp.items[qp.index].r + '"]').click();
    await tick(20);
    ok(!!doc.querySelector("#answerBox strong"), "quiz pianta: spiegazione " + (i + 1));
    doc.querySelector("[data-next-quiz]").click();
    await tick(30);
  }
  ok(!!doc.querySelector(".result-panel"), "quiz pianta: risultato");
  ok(/100%/.test(doc.querySelector(".score-ring").textContent), "quiz pianta: punteggio pieno");
  ok(!!doc.querySelector('a[href="#/pianta/withania"]'), "quiz pianta: ritorno alla scheda");
  win.NP.app.state.quiz = null;
  await go("#/quiz/pianta/inesistente");
  ok(!!doc.querySelector(".empty-state"), "quiz pianta: pianta inesistente");
  await go("#/quiz");
  await tick(20);

  // Neura chat
  await go("#/neura");
  ok(!!doc.querySelector(".chat-panel"), "neura: pannello chat");
  const ni = doc.querySelector("#neuraInput");
  ni.value = "a cosa serve la malva?";
  doc.querySelector("#neuraSend").click();
  await tick(500);
  ok(/Malva/i.test(doc.querySelector("#chatLog").textContent), "neura: risposta sulla malva");

  ni.value = "parlami delle spezierie d'abbazia";
  doc.querySelector("#neuraSend").click();
  await tick(500);
  ok(/Casamari/i.test(doc.querySelector("#chatLog").textContent), "neura: risponde sulle spezierie");
  ok(doc.querySelector('#chatLog a[href="#/spezierie"]') !== null, "neura: collega la mappa delle spezierie");

  ni.value = "fammi una domanda di quiz";
  doc.querySelector("#neuraSend").click();
  await tick(500);
  ok(!!doc.querySelector(".neura-quiz"), "neura: quiz generato");
  const nq = doc.querySelector('.neura-quiz .option[data-correct="1"]');
  if (nq) {
    nq.click();
    await tick(20);
    ok(/Giusto/.test(doc.querySelector(".neura-quiz").textContent), "neura: quiz corretto");
  }

  // Controllo sicurezza
  doc.querySelector("#checkText").value = "iperico e pillola";
  doc.querySelector("#chk-farmaci").checked = true;
  doc.querySelector("#checkBtn").click();
  await tick(30);
  const checkText = doc.querySelector("#checkResult").textContent;
  ok(/Iperico/i.test(checkText), "neura: controllo cita iperico");
  ok(/contraccett/i.test(checkText), "neura: controllo cita contraccettivi");
  ok(/alto/i.test(checkText), "neura: livello alto");

  // I Discorsi di Matthioli
  await go("#/matthioli");
  ok(/I Discorsi di Mattioli/i.test(doc.querySelector("h1").textContent), "matthioli: titolo");
  ok(doc.querySelectorAll(".data-table tbody tr").length >= 5, "matthioli: tabella delle edizioni");
  ok(/pubblico dominio/i.test(doc.body.textContent), "matthioli: nota sul pubblico dominio");
  ok(doc.querySelectorAll(".timeline li").length >= 8, "matthioli: biografia");
  ok(doc.querySelectorAll(".source-list a").length >= 8, "matthioli: fonti");

  // Sopravvivenza
  await go("#/sopravvivenza");
  ok(doc.querySelectorAll("[data-survival-tab]").length === 3, "sopravvivenza: tre livelli");
  ok(doc.querySelectorAll("[data-survival-panel]").length === 3, "sopravvivenza: tre pannelli");
  ok(!doc.querySelector('[data-survival-panel="base"]').hidden, "sopravvivenza: base visibile");
  ok(doc.querySelector('[data-survival-panel="esperto"]').hidden, "sopravvivenza: esperto nascosto");
  doc.querySelector('[data-survival-tab="intermedio"]').click();
  await tick(30);
  ok(!doc.querySelector('[data-survival-panel="intermedio"]').hidden, "sopravvivenza: cambio livello");
  ok(doc.querySelector('[data-survival-panel="base"]').hidden, "sopravvivenza: base nascosta");
  ok(doc.querySelectorAll(".skill").length >= 24, "sopravvivenza: schede pratiche");
  await go("#/sopravvivenza/esperto");
  ok(!doc.querySelector('[data-survival-panel="esperto"]').hidden, "sopravvivenza: link diretto al livello esperto");
  ok(/112/.test(doc.body.textContent), "sopravvivenza: numero di emergenza");

  // Saperi antichi
  await go("#/spezierie");
  ok(doc.querySelectorAll(".info-card").length === win.NP.spezierie.length, "spezierie: una scheda per luogo");
  ok(/Casamari/.test(doc.body.textContent), "spezierie: l’abbazia di Casamari");
  ok(doc.querySelectorAll('.info-card a[target="_blank"]').length >= 2, "spezierie: collegamenti ufficiali");
  ok(doc.querySelectorAll(".info-card").length === 9, "spezierie: nove schede");
  ok(/Strega/.test(doc.body.textContent), "spezierie: la liquoreria di Benevento");
  ok(doc.querySelector('.info-card a[href="https://www.strega.it/"]') !== null, "spezierie: sito ufficiale Strega");
  ok(/Carpano/.test(doc.body.textContent), "spezierie: il vermouth di Torino");

  await go("#/amari");
  ok(doc.querySelectorAll("[data-amaro-cat]").length === win.NP.amariCategorie.length + 1, "amari: filtri per categoria");
  ok(doc.querySelectorAll(".toxic-card").length === win.NP.amari.length, "amari: una scheda per amaro");
  doc.querySelector('[data-amaro-cat="monastici"]').click();
  await tick(30);
  ok(doc.querySelectorAll("[data-amaro-group]:not([hidden])").length === 1, "amari: filtro per categoria");
  ok(/Prezzi e disponibilità/.test(doc.body.textContent), "amari: come verificare i prezzi");
  ok(doc.querySelectorAll('.toxic-card a[href^="#/pianta/"]').length >= 8, "amari: le piante citate rimandano all’erbario");
  ok(doc.querySelector('.data-table a[href="#/pianta/genziana"]') !== null, "amari: la genziana ha la sua scheda");
  ok(doc.querySelector('.data-table a[href="#/pianta/cardo-santo"]') !== null, "amari: il cardo santo non si confonde con il cardo mariano");
  ok(doc.querySelector('.data-table a[href="#/pianta/cardo-mariano"]') === null, "amari: nessun collegamento sbagliato al cardo mariano");

  await go("#/balsamico");
  ok(doc.querySelectorAll(".month-tab").length === 12, "tempo balsamico: dodici mesi");
  doc.querySelector('.month-tab[data-month="6"]').click();
  await tick(70);
  ok(/sole nel barattolo/i.test(doc.querySelector(".panel h2").textContent), "tempo balsamico: giugno");
  ok(doc.querySelectorAll('.pill a[href^="#/pianta/"]').length >= 4, "tempo balsamico: le piante raccolte rimandano all'erbario");
  ok(doc.querySelector('.pill a[href="#/pianta/iperico"]') !== null, "tempo balsamico: l'iperico ha la sua scheda");
  ok(doc.querySelectorAll('.panel ul a[href^="#/pianta/"]').length >= 1, "tempo balsamico: anche le preparazioni citano le schede");

  await go("#/fitoalimurgia");
  ok(doc.querySelectorAll('.prep a[href^="#/pianta/"]').length >= 3, "fitoalimurgia: le piante citate rimandano all'erbario");
  ok(doc.querySelector('.prep a[href="#/pianta/ortica"]') !== null, "fitoalimurgia: l'ortica ha la sua scheda");
  ok(doc.querySelector('.prep a[href="#/pianta/sambuco"]') !== null, "fitoalimurgia: il sambuco ha la sua scheda");
  ok(doc.querySelector('.prep a[href="#/pianta/tarassaco"]') !== null, "fitoalimurgia: il tarassaco ha la sua scheda");

  await go("#/funghi");
  ok(doc.querySelectorAll(".toxic-card").length === win.NP.funghi.length, "funghi: una scheda per specie");
  ok(doc.querySelectorAll(".rule").length === 8, "funghi: otto regole del bosco");
  ok(/112/.test(doc.body.textContent), "funghi: numero di emergenza");

  await go("#/estrazioni");
  ok(doc.querySelectorAll(".prep").length === win.NP.estrazioni.length, "estrazioni: una preparazione per scheda");
  ok(/vietata/i.test(doc.body.textContent), "estrazioni: la distillazione in casa è raccontata come vietata");
  ok(doc.querySelectorAll('.prep a[href^="#/pianta/"]').length >= 4, "estrazioni: le piante rimandano all’erbario");
  ok(doc.querySelector('.prep a[href="#/pianta/iperico"]') !== null, "estrazioni: l’iperico ha la sua scheda");
  ok(doc.querySelector('.prep a[href="#/pianta/sambuco"]') !== null, "estrazioni: il sambuco ha la sua scheda");

  // Licenze e FAQ
  await go("#/licenze");
  ok(doc.querySelectorAll("details.glossary-item").length === 8, "licenze: 8 FAQ");
  ok(doc.body.textContent.indexOf("CC BY-NC-SA 4.0") !== -1, "licenze: CC BY-NC-SA");
  ok(doc.body.textContent.indexOf("MIT") !== -1, "licenze: MIT");
  ok(doc.querySelectorAll(".download-card").length === 3, "licenze: tre versioni del Vademecum");
  ok(doc.querySelectorAll('.download-card a[href$=".pdf"]').length === 3, "licenze: tre download PDF");
  ok(/lato corto/i.test(doc.body.textContent), "licenze: istruzioni per il libricino");

  // Tema
  const before = doc.documentElement.getAttribute("data-theme");
  doc.querySelector("#themeBtn").click();
  const after = doc.documentElement.getAttribute("data-theme");
  ok(before !== after, "tema: cambiato");
  ok(win.localStorage.getItem("naturopata-digitale:v1:theme") === after, "tema: salvato");

  // Menu mobile
  doc.querySelector("#menuBtn").click();
  ok(doc.querySelector("#mainNav").classList.contains("is-open"), "menu: apertura");

  // 404
  await go("#/pagina-inesistente");
  ok(/non trovata/i.test(doc.body.textContent), "404: pagina non trovata");

  // Pagina di download: impronte SHA-256 lette dall'API delle release
  const improntaA = "1f" + "a".repeat(62);
  const improntaB = "2f" + "b".repeat(62);
  const releaseJson = {
    tag_name: "v1.2.0",
    assets: [
      { name: "Naturopata-Digitale-Windows-x64.exe", digest: "sha256:" + improntaA },
      { name: "Naturopata-Digitale-Linux-amd64.deb", digest: "sha256:" + improntaB },
      { name: "SHA256SUMS.txt", digest: "sha256:" + "3f" + "c".repeat(62) },
      { name: "senza-digest.bin", digest: null }
    ]
  };
  const sumsText = JSON.stringify(releaseJson);
  const paginaScarica = fs.readFileSync(path.join(root, "scarica", "index.html"), "utf8");
  function sumsPage(fetchImpl) {
    return new JSDOM(paginaScarica, {
      url: "https://danilodauria.github.io/naturopata-digitale/scarica/",
      runScripts: "dangerously",
      beforeParse(window) { window.fetch = fetchImpl; }
    });
  }

  const conImpronte = sumsPage(() => Promise.resolve({ ok: true, json: () => Promise.resolve(releaseJson) }));
  await tick(60);
  const sd = conImpronte.window.document;
  const righe = sd.querySelectorAll(".sums-table tbody tr");
  ok(righe.length === 2, "scarica: solo i pacchetti in tabella (escluso SHA256SUMS.txt)");
  ok(!sd.querySelector(".sums-table").hidden, "scarica: tabella visibile dopo il caricamento");
  ok(righe[0].querySelector("th").textContent === "Naturopata-Digitale-Linux-amd64.deb", "scarica: righe in ordine alfabetico");
  ok(righe[1].querySelector("th").textContent === "Naturopata-Digitale-Windows-x64.exe", "scarica: nome del file in tabella");
  const impronte = Array.from(righe).map((r) => r.querySelector("code").textContent);
  ok(impronte.indexOf(improntaA) !== -1 && impronte.indexOf(improntaB) !== -1, "scarica: impronte senza prefisso sha256:");
  ok(impronte.every((h) => /^[a-f0-9]{64}$/.test(h)), "scarica: impronte di 64 caratteri esadecimali");
  ok(/v1\.2\.0/.test(sd.querySelector(".sums-status").textContent), "scarica: versione nello stato");
  ok(sd.querySelectorAll(".sums-cmd").length === 4, "scarica: comandi per i tre sistemi");

  const senzaImpronte = sumsPage(() => Promise.reject(new Error("offline")));
  await tick(60);
  const sf = senzaImpronte.window.document;
  ok(sf.querySelector(".sums-table").hidden, "scarica: tabella nascosta se il file non arriva");
  ok(/SHA256SUMS\.txt/.test(sf.querySelector(".sums-status").textContent), "scarica: rinvio al file delle impronte");
  conImpronte.window.close();
  senzaImpronte.window.close();

  // Le ancore delle rotte portano alla sezione, non solo alla pagina
  await go("#/sicurezza#numeri");
  ok(!!doc.getElementById("numeri"), "router: #/sicurezza#numeri arriva ai numeri utili");
  await go("#/neura#voce");
  ok(!!doc.getElementById("voce"), "router: #/neura#voce arriva alla sezione Voce");

  // Errori runtime
  ok(errors.length === 0, "nessun errore JavaScript: " + errors.slice(0, 3).join(" | "));

  console.log("\n" + total + " controlli DOM, " + failures + " errori.");
  if (failures) {
    console.error("Test DOM fallito.");
    process.exit(1);
  }
  console.log("Test DOM superato.");
  dom.window.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
