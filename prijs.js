/* ============================================================================
   prijs.js — DE ENIGE BRON VOOR PRIJZEN.
   Ingeladen door site.html, app.html en (als spiegel) schema.sql.

   Waarom dit bestaat: de staffel stond in site.html, in app.html en in de
   database, en liep uit elkaar. Eén getal op drie plekken is drie kansen om
   iets anders te beloven dan je rekent.

   ⚠️ SCHIJVEN, GEEN VLAKKE BANDEN. Met een vlak tarief per band leverde
   €4.999 ons €1.550 op en €5.000 nog €1.400 — een klant die zijn budget
   verhoogde kostte ons dan €150 per maand. Elk DEEL van het budget valt nu in
   zijn eigen band, zoals de inkomstenbelasting.

   ⚠️ DE INTRODUCTIE IS GEEN GRATIS ADVERTENTIEGELD. De klant betaalt zijn
   budget zelf. Vrijgesteld is alleen de beheervergoeding over de eerste €250
   die hij besteedt, één keer, per geverifieerd KvK-nummer.

   ⚠️ Deze berekening is de ZICHTBARE helft. Wat er werkelijk wordt afgeboekt
   hoort server-side opnieuw berekend te worden, en budget wordt pas gestort
   na een geverifieerde webhook van de betaalprovider. Vertrouw dit bestand
   nooit voor een boeking.
   ========================================================================== */
(function (root) {
  "use strict";

  var PRIJS = {
    /* [ondergrens, bovengrens, tarief] — in hele euro's */
    SCHIJVEN: [
      [0,      500,      0.39],
      [500,    1000,     0.37],
      [1000,   2500,     0.34],
      [2500,   5000,     0.31],
      [5000,   10000,    0.28],
      [10000,  Infinity, 0.25]
    ],

    INTRO_BUDGET: 250,     /* waarover de vergoeding wordt kwijtgescholden */
    MIN_STORTING: 250,     /* ondergrens per storting, excl. btw */
    /* ✅ Go, 29 november: 3000. Stond op 1000 en dat was aantoonbaar te laag.
       Meta laat een advertentieset pas uit de leerfase bij ~50 conversies per
       7 dagen. Bij ±€14 per formulierinzending levert €1.000/maand er 16,7 —
       een derde van wat nodig is, dus zo'n set leert nooit en presteert
       structureel slechter dan de gedeelde pool. €3.000 is precies de
       drempel waar 50/week gehaald wordt.
       ⚠️ Dit getal hangt aan de kostprijs per inzending. Wordt die gemeten en
       blijkt hij €10 of €20, dan verschuift deze grens mee naar €2.150 of
       €4.300. Niet vergeten als de eerste cijfers binnen zijn. */
    EIGEN_CAMPAGNE: 3000,  /* vanaf dit maandbudget een eigen advertentieset */
    BTW: 0.21,

    /* beheervergoeding over een budget, in schijven */
    fee: function (budget) {
      var s = 0, i, a, z, r;
      for (i = 0; i < this.SCHIJVEN.length; i++) {
        a = this.SCHIJVEN[i][0]; z = this.SCHIJVEN[i][1]; r = this.SCHIJVEN[i][2];
        if (budget <= a) break;
        s += (Math.min(budget, z) - a) * r;
      }
      return s;
    },

    /* effectief percentage, voor weergave */
    pct: function (budget) {
      return budget > 0 ? this.fee(budget) / budget * 100 : 0;
    },

    /* de eenmalige vrijstelling: wat de eerste €250 gekost zou hebben */
    introKorting: function (budget, alGebruikt) {
      if (alGebruikt) return 0;
      return Math.min(budget, this.INTRO_BUDGET) * this.SCHIJVEN[0][2];
    },

    /* ------------------------------------------------------------------
       overLooptijd — DE ENE SOM VOOR EEN CAMPAGNE MET EEN LOOPTIJD.

       Toegevoegd 30 november, nadat op twee plekken verschillend gerekend
       bleek te worden:
         · de calculator trok de EENMALIGE korting van elke maand af
           (EUR 500/mnd over 90 dagen: EUR 1.792,50 waar EUR 1.987,50 hoort);
         · het budgetscherm haalde de hele storting door de staffel alsof
           het één maandbudget was, waardoor wie vooruit betaalde in een
           goedkopere schijf viel.

       De staffel is een MAANDtarief. Dus:
           maandbudget      = dagbudget x 30
           vergoeding       = fee(maandbudget) x (dagen/30)
           advertentiebudget= maandbudget x (dagen/30)
           korting          = eenmalig, en NOOIT meer dan de vergoeding
                              van deze periode

       ⚠️ Die laatste begrenzing is geen detail. Zonder hem gaf EUR 5 per dag
       over 7 dagen een NEGATIEF bedrag, en EUR 10 per dag over 14 dagen een
       rekening van EUR 97,10 voor EUR 140 aan advertenties — dan leggen wij
       geld bij. De belofte is "geen beheervergoeding over je eerste EUR 250",
       niet "geld toe".
       ------------------------------------------------------------------ */
    overLooptijd: function (dagbudget, dagen, alGebruikt) {
      var maand   = dagbudget * 30;
      var deel    = dagen / 30;
      var fee     = this.fee(maand) * deel;
      var adv     = maand * deel;
      var korting = Math.min(this.introKorting(maand, alGebruikt), fee);
      var excl    = adv + fee - korting;
      var btw     = excl * this.BTW;
      /* ⚠️ WAT JE VANDAAG BETAALT IS NIET ALTIJD WAT DE CAMPAGNE KOST.
         Er is een ondergrens van EUR 250 per storting. Een campagne van
         EUR 250 per maand over 14 dagen kost EUR 116,67 — en die kon je dus
         wel samenstellen maar niet kopen. Het scherm toonde een bedrag dat
         nergens op sloeg.
         Nu drie getallen in plaats van één, want dat zijn de drie vragen die
         iemand vlak voor het betalen heeft:
            stort   wat er vandaag van je rekening gaat (nooit onder het minimum)
            excl    wat deze campagne kost
            rest    wat er overblijft voor daarna
         Blijft er iets over, dan is dat geen verlies maar budget dat staat.
         ⚠️ Het verschil is ADVERTENTIEBUDGET, geen vergoeding: over wat niet
         besteed is rekenen we niets. Daarom gaat `rest` naar advertentie en
         niet naar de fee. */
      var minimum = this.MIN_STORTING;
      var stort   = Math.max(excl, minimum);
      var rest    = stort - excl;
      var btwStort = stort * this.BTW;
      return { dagbudget: dagbudget, dagen: dagen, maandbudget: maand,
               advertentie: adv, fee: fee, korting: korting,
               excl: excl, btw: btw, totaal: excl + btw,
               stort: stort, rest: rest,
               stort_incl: stort + btwStort, btw_stort: btwStort,
               onder_minimum: excl < minimum,
               pct: maand > 0 ? this.fee(maand) / maand * 100 : 0 };
    },

    /* de hele rekening in één keer */
    bereken: function (budget, alGebruikt) {
      var fee = this.fee(budget);
      var kor = this.introKorting(budget, alGebruikt);
      var sub = budget + fee - kor;
      var btw = sub * this.BTW;
      return {
        budget: budget, fee: fee, pct: this.pct(budget),
        korting: kor, subtotaal: sub, btw: btw, totaal: sub + btw
      };
    }
  };

  root.PRIJS = PRIJS;
  if (typeof module !== "undefined" && module.exports) module.exports = PRIJS;
})(typeof window !== "undefined" ? window : globalThis);
