// Your cards, tokens, belt and deck are kept on the server (see server.js).
// Every card you get is a numbered copy: #1, #2, #3 ... The number is never used again,
// even after the card is scrapped. The number has no effect on how the card plays.


const VERSIONS = ["normal", "holographic", "foil", "holofoil"];
const VERSION_CHANCE = { normal: 0.70, holographic: 0.20, foil: 0.08, holofoil: 0.02 };
const VERSION_TOKENS = { normal: 1, holographic: 2, foil: 3, holofoil: 4 };
const VERSION_LABEL = { normal: "Normal", holographic: "Holo", foil: "Foil", holofoil: "Holofoil" };

const PACK_SIZE = 6;
const PACK_COST = 10;               // tokens for an Opener Pack or an Ending Pack
const ENDING_CHANCE = 0.25;         // chance that a card in a daily pack is an ending (the first one always is)
const CURRENT_BELT_CHANCE = 0.6;    // chance that a card comes from your current belt (otherwise a lower belt)
const PROMOTION_SHARE = 0.75;       // how much of a belt's openers you must own to be promoted

// ---------- Looking at copies ----------

const cardOf = (copy) => OPENERS_BY_ID[copy.cardId] || ENDINGS_BY_ID[copy.cardId];
const kindOf = (copy) => (ENDINGS_BY_ID[copy.cardId] ? "e" : "o");

// The card together with the number and version of one copy, ready for card()
const copyView = (copy) => ({ ...cardOf(copy), serial: copy.serial, version: copy.version });

const copyBySerial = (save, serial) => save.copies.find((copy) => copy.serial === serial);

// The copies in your deck. "deck" = openers, "endingDeck" = endings
const deckCopies = (save, listName) => {
    return save[listName].map((serial) => copyBySerial(save, serial)).filter(Boolean);
};

const unlockedBelts = (save) => BELTS.slice(0, BELTS.indexOf(save.belt) + 1);

// ---------- Belt promotion ----------

function beltProgress(save) {
    const total = O.filter((card) => card.belt === save.belt).length;
    const need = Math.ceil(total * PROMOTION_SHARE);

    const ownedCards = new Set(
        save.copies
            .filter((copy) => OPENERS_BY_ID[copy.cardId] && OPENERS_BY_ID[copy.cardId].belt === save.belt)
            .map((copy) => copy.cardId)
    );

    const next = BELTS[BELTS.indexOf(save.belt) + 1] || null;

    return { owned: ownedCards.size, total, need, next, ready: next !== null && ownedCards.size >= need };
}

// ---------- Scrapping ----------

const scrapValue = (copy) => VERSION_TOKENS[copy.version];

// For every card you own more than once, the copies you could scrap:
// all of them except the best one (the rarest version, then the lowest number)
function extraCopies(save) {
    const byCard = {};

    save.copies.forEach((copy) => {
        byCard[copy.cardId] = byCard[copy.cardId] || [];
        byCard[copy.cardId].push(copy);
    });

    const extras = [];

    Object.values(byCard).forEach((copies) => {
        const sorted = [...copies].sort((a, b) => {
            return VERSIONS.indexOf(b.version) - VERSIONS.indexOf(a.version) || a.serial - b.serial;
        });

        extras.push(...sorted.slice(1));
    });

    return extras;
}

// One copy of each card you own: the best version (used for Random and Strongest)
function bestCopyPerCard(copies) {
    const best = {};

    copies.forEach((copy) => {
        const current = best[copy.cardId];

        if (!current || VERSIONS.indexOf(copy.version) > VERSIONS.indexOf(current.version)) {
            best[copy.cardId] = copy;
        }
    });

    return Object.values(best);
}
