#!/usr/bin/env node
/* Legge docs/IDEE.md, controlla la tabella e dice da dove ripartire.
   Non modifica niente: è il promemoria permanente del lavoro di miglioramento. */
"use strict";

const fs = require("fs");
const path = require("path");

const file = path.join(__dirname, "..", "docs", "IDEE.md");
if (!fs.existsSync(file)) {
  console.error("Manca docs/IDEE.md: il registro delle idee.");
  process.exit(1);
}

const testo = fs.readFileSync(file, "utf8");
const righe = testo.split(/\r?\n/).filter((r) => /^\|\s*\d+\s*\|/.test(r));
if (!righe.length) {
  console.error("docs/IDEE.md non contiene la tabella delle idee.");
  process.exit(1);
}

const statiAmmessi = ["fatto", "in corso", "da fare"];
const idee = [];
const problemi = [];

righe.forEach((riga, i) => {
  const celle = riga.split("|").slice(1, -1).map((c) => c.trim());
  if (celle.length < 5) {
    problemi.push("riga " + (i + 1) + ": servono cinque colonne (#, idea, stato, versione, verifica)");
    return;
  }
  const [n, titolo, stato, versione, verifica] = celle;
  const numero = parseInt(n, 10);
  if (numero !== i + 1) problemi.push("riga " + (i + 1) + ": il numero dovrebbe essere " + (i + 1) + ", è " + n);
  if (!titolo) problemi.push("idea " + n + ": titolo mancante");
  if (statiAmmessi.indexOf(stato) === -1) problemi.push("idea " + n + ": stato «" + stato + "» non ammesso");
  if (stato === "fatto" && !/^\d+\.\d+\.\d+$/.test(versione)) problemi.push("idea " + n + ": fatta ma senza versione");
  if (!verifica) problemi.push("idea " + n + ": manca la verifica");
  idee.push({ numero, titolo, stato, versione, verifica });
});

if (problemi.length) {
  console.error("Registro delle idee non coerente:\n- " + problemi.join("\n- "));
  process.exit(1);
}

const fatte = idee.filter((x) => x.stato === "fatto");
const prossima = idee.find((x) => x.stato !== "fatto");

console.log("Idee registrate: " + idee.length + " · fatte: " + fatte.length + " · da fare: " + (idee.length - fatte.length));
if (fatte.length) {
  console.log("Ultima fatta: #" + fatte[fatte.length - 1].numero + " " + fatte[fatte.length - 1].titolo + " (v" + fatte[fatte.length - 1].versione + ")");
}
if (prossima) {
  console.log("\nProssima idea: #" + prossima.numero + " " + prossima.titolo);
  console.log("Verifica: " + prossima.verifica);
} else {
  console.log("\nTutte le idee del registro sono state realizzate.");
}
