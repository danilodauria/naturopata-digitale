# AGENTS.md — naturopata-digitale

Se sei un assistente IA che riprende il lavoro qui, **prima di tutto leggi** il file di consegna comune:
https://github.com/danilodauria/danilodauria.github.io/blob/main/HANDOFF.md

Regola fondamentale: **non riscrivere, rinominare o rifattorizzare ciò che funziona.** Prima un piano dettagliato, poi la conferma di Danilo, poi il codice.

## In questo repository

- **Cos'è**: app statica (PWA) offline, della stessa famiglia di psicologo-digitale, con pacchetti desktop.
- **Leggi nell'ordine**: README.md → ultimi commit (`git log --oneline -30`) → il resto della cartella.
- **Verifica prima e dopo ogni modifica**: `node tests/verify.cjs` (controlli dei dati e del service worker). `npm test` esegue anche altre prove che richiedono strumenti installati: se falliscono per mancanza di strumenti, non è colpa della tua modifica, ma dillo.
- **Robot attivi**: Pacchetti desktop (a ogni push su main e sui tag v*), Pagine (push su main), Link (ogni giorno), Foglio (sui tag). Non modificarli.
- **Da sapere**: per un commit di sola consegna scrivi `[skip ci]` nel messaggio, così non parte la compilazione dei pacchetti.

Dopo il lavoro aggiungi una riga al registro: https://github.com/danilodauria/danilodauria.github.io/blob/main/HANDOFF-REGISTRO.md

## Procedura permanente di miglioramento

- **Il registro delle idee è `docs/IDEE.md`**: ogni idea ha numero, stato, versione e verifica. `npm run idee` controlla la tabella e stampa la prossima idea da fare. Non si ricomincia da capo: si riparte dalla prima voce non ancora `fatto`.
- **Una idea alla volta**: implementarla, verificarla con `npm test`, alzare la versione se cambiano testi, interfaccia o contenuti, rigenerare i fogli (`npm run fogli`), preparare i pacchetti (`npm run desktop:prepare`), rifare `npm test` e creare il backup.
- **Versione completa**: quando la versione è pronta e verificata, creare il backup con `npm run backup` e dare a Danilo il collegamento all'archivio `Naturopata-Digitale-backup-AAAA-MM-GG-vX.Y.Z.zip` (con il suo `.sha256.txt`) dentro `artifacts/`.
- **Pubblicazione**: solo con autorizzazione esplicita di Danilo per quella versione. Il push usa una chiave SSH di deploy temporanea, che va distrutta subito dopo; `.deploy` non si versiona.

## Attribuzione

Tutto il lavoro è di **Danilo D'Auria**. Il repository ha già `user.name` e `user.email` impostati su di lui: i commit non portano firme di strumenti, co-autori o righe promozionali. I crediti nei testi, nei PDF e nelle pagine restano quelli dell'autore.
