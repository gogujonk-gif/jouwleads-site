/* ============================================================================
   afspraken.js — DE ENIGE BRON VOOR WAT WIJ JURIDISCH BELOVEN.

   Waarom dit bestaat. Gemeten op 1 december, §17 van de opdracht:

     lander.html    BEWAREN = "12 maanden"     ← wat de CONSUMENT leest
     privacy.html   "Gesprekken en aanvragen: 24 maanden"
     app.html       "Wij bewaren gesprekken en aanvragen 24 maanden"

   Drie plekken, twee antwoorden. De consument krijgt de kortste te lezen en
   wij schrijven elders de langste op. Dat is de verkeerde kant op: je mag niet
   langer bewaren dan je hebt gezegd.

   ⚠️ GO MOET HIER EEN KEUZE IN MAKEN. Ik heb 12 maanden aangehouden, want dat
      is de belofte die al op een LIVE pagina staat en dus al aan consumenten is
      gedaan. 24 maanden is commercieel handiger (langere historie voor de
      vakman, betere benchmarks) maar vraagt dan een aanpassing van de
      consumententekst vóór de eerste echte aanvraag. Dit is een juridische
      afweging en geen technische — ik leg hem vast, ik beslis hem niet.

   ⚠️ EN EEN TERMIJN BELOVEN IS NIET HETZELFDE ALS HEM UITVOEREN. Tot 1 december
      verwijderde NIETS ooit iets:
          grep "delete from aanvragen" → niets buiten een commentaarregel
      §17: "Een privacyverklaring die automatische verwijdering belooft terwijl
      geen verwijderingsproces bestaat, is onvoldoende." Dat proces staat in
      patch 20; het moet nog wél ingepland worden (zie daar).
   ========================================================================== */
(function (root) {
  "use strict";

  var AFSPRAKEN = {
    /* ---- BEWAARTERMIJNEN ---- */
    /* aanvragen en gesprekken, na het laatste contact */
    BEWAREN_MAANDEN: 12,
    /* de administratie: facturen, stortingen, boekingen. Dit is geen keuze —
       art. 52 AWR schrijft zeven jaar voor en daar gaat de AVG niet overheen. */
    ADMINISTRATIE_JAAR: 7,
    /* het bewijs van toestemming zelf blijft langer dan de aanvraag: zonder dat
       kunnen we achteraf niet aantonen dát er toestemming was, en dan is de
       verwerking die al heeft plaatsgevonden niet te verantwoorden. */
    TOESTEMMING_MAANDEN: 36,

    /* ---- WIE WIJ ZIJN ---- */
    BEDRIJF: "JouwLeads.nl",
    KVK: "91204879",
    PLAATS: "Koog aan de Zaan",
    MAIL: "hallo@jouwleads.nl",

    /* ---- VERWERKERS ----
       ⚠️ Deze lijst hoort te kloppen met wat er daadwerkelijk draait. Staat er
       straks een AI-dienst bij voor de kwalificatie, dan hoort die hier erbij
       vóór hij wordt aangezet — niet erna. */
    VERWERKERS: [
      { naam: "Supabase", rol: "database en inloggen", regio: "EU (Frankfurt)" },
      { naam: "Meta Platforms", rol: "advertenties en WhatsApp", regio: "EU/VS" },
      { naam: "GitHub Pages", rol: "hosting van de pagina's", regio: "VS" },
      { naam: "Mollie", rol: "betalingen", regio: "EU" }
    ],

    /* leesbare vorm, zodat elke pagina dezelfde woorden gebruikt */
    bewaren: function () { return this.BEWAREN_MAANDEN + " maanden" },
    administratie: function () { return this.ADMINISTRATIE_JAAR + " jaar" },

    /* ---- data-cfg ECHT INVULLEN ----
       ⚠️ privacy.html en voorwaarden.html stonden vol met
       <span data-cfg="BEWAAR_MND">24</span>, en NIETS vulde die in. Het
       commentaar in privacy.html gaf het zelf toe: "Wijzig je CFG in
       site.html, wijzig het hier dan mee." Een markering die alleen een
       herinnering is, is precies hoe 24 en 12 naast elkaar konden bestaan.
       Nu vult deze functie ze, en wat er in de html staat is nog slechts de
       terugval voor het geval dit script niet laadt. */
    vulIn: function (doc) {
      var d = doc || (typeof document !== "undefined" ? document : null);
      if (!d) return 0;
      var kaart = {
        MERK: this.BEDRIJF.replace(/\.nl$/, ""),
        BEDRIJF: this.BEDRIJF,
        KVK: this.KVK,
        POSTPLAATS: this.PLAATS,
        MAIL: this.MAIL,
        BEWAAR_MND: String(this.BEWAREN_MAANDEN),
        ADMIN_JAAR: String(this.ADMINISTRATIE_JAAR),
        TOESTEMMING_MND: String(this.TOESTEMMING_MAANDEN)
      };
      var n = 0;
      var lijst = d.querySelectorAll("[data-cfg]");
      for (var i = 0; i < lijst.length; i++) {
        var k = lijst[i].getAttribute("data-cfg");
        /* ⚠️ Alleen invullen wat we KENNEN. Een onbekende sleutel leeg maken
           zou een naam of adres van de pagina laten verdwijnen, en dat is
           erger dan een waarde die een keer niet is bijgewerkt. */
        if (Object.prototype.hasOwnProperty.call(kaart, k)) {
          lijst[i].textContent = kaart[k]; n++;
        }
      }
      return n;
    }
  };

  if (typeof module === "object" && module.exports) module.exports = AFSPRAKEN;
  else root.AFSPRAKEN = AFSPRAKEN;
})(typeof globalThis !== "undefined" ? globalThis : this);
