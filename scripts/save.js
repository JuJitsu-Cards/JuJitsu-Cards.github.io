// Everything you own is saved in this browser: your cards, tokens, belt and deck.
// Every card you get is a numbered copy: #1, #2, #3 ... The number is never used again,
// even after the card is scrapped. The number has no effect on how the card plays.

const SAVE_KEY = "jc_save";

const VERSIONS = ["normal", "holographic", "foil", "holofoil"];
const VERSION_CHANCE = { normal: 0.70, holographic: 0.20, foil: 0.08, holofoil: 0.02 };
const VERSION_TOKENS = { normal: 1, holographic: 2, foil: 3, holofoil: 4 };
const VERSION_LABEL = { normal: "Normal", holographic: "Holo", foil: "Foil", holofoil: "Holofoil" };

const PACK_SIZE = 6;
const PACK_COST = 10;               // tokens for an Opener Pack or an Ending Pack
const ENDING_CHANCE = 0.25;         // chance that a card in a daily pack is an ending (the first one always is)
const CURRENT_BELT_CHANCE = 0.6;    // chance that a card comes from your current belt (otherwise a lower belt)
const PROMOTION_SHARE = 0.75;       // how much of a belt's openers you must own to be promoted

function newSave() {
    return {
        nextSerial: 1,      // the next number to give out
        copies: [],         // { serial, cardId, version }
        tokens: 0,
        belt: "yellow",
        lastDailyPack: "",
        deck: [],           // serial numbers of the 5 openers in your deck
        endingDeck: [],     // serial numbers of the endings in your deck
        starterReady: true  // the 12-card starter pack is waiting to be opened
    };
}

function getSave() {
    let save = store.get(SAVE_KEY, null);

    if (!save) {
        save = newSave();
        writeSave(save);
    }

    applyBeltAccent(save.belt);
    return save;
}

function writeSave(save) {
    store.set(SAVE_KEY, save);
    applyBeltAccent(save.belt);
}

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

// ---------- Getting cards ----------

function addCopy(save, card, version) {
    const copy = { serial: save.nextSerial, cardId: card.id, version: version };
    save.nextSerial += 1;
    save.copies.push(copy);
    return copy;
}

function rollVersion() {
    let roll = Math.random();

    for (const version of VERSIONS) {
        roll -= VERSION_CHANCE[version];
        if (roll < 0) {
            return version;
        }
    }

    return "normal";
}

// kind: "o" for an opener, "e" for an ending
function drawCard(save, kind, onlyCurrentBelt = false) {
    const lowerBelts = unlockedBelts(save).slice(0, -1);
    const useLowerBelt = !onlyCurrentBelt && lowerBelts.length > 0 && Math.random() >= CURRENT_BELT_CHANCE;
    const belt = useLowerBelt ? rnd(lowerBelts) : save.belt;
    const pool = (kind === "o" ? O : E).filter((card) => card.belt === belt);

    return rnd(pool);
}

// kinds: a list with "o" or "e" for every card in the pack
function openPack(save, kinds, onlyCurrentBelt = false) {
    return kinds.map((kind) => addCopy(save, drawCard(save, kind, onlyCurrentBelt), rollVersion()));
}

// A daily pack: the first card is always an ending, every other card has a 25% chance
function dailyKinds() {
    const kinds = Array.from({ length: PACK_SIZE }, (_, index) => {
        return index === 0 || Math.random() < ENDING_CHANCE ? "e" : "o";
    });

    return shuf(kinds);
}

// The starter pack: 12 different yellow cards, so you can build a deck right away.
function openStarterPack(save) {
    if (!save.starterReady) {
        return [];
    }

    save.starterReady = false;
    const yellowOpeners = shuf(O.filter((card) => card.belt === "yellow"));
    const yellowEndings = E.filter((card) => card.belt === "yellow");
    const starterCards = [...yellowOpeners.slice(0, 7), ...yellowEndings];

    return starterCards.map((card) => addCopy(save, card, rollVersion()));
}

// ---------- Daily pack ----------

function todayKey() {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return now.getFullYear() + "-" + month + "-" + day;
}

const canOpenDaily = (save) => save.lastDailyPack !== todayKey();

function msUntilTomorrow() {
    const now = new Date();
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

    return tomorrow - now;
}

function openDailyPack(save) {
    if (!canOpenDaily(save)) {
        return [];
    }

    save.lastDailyPack = todayKey();
    return openPack(save, dailyKinds());
}

// ---------- Buying packs with tokens ----------

function buyPack(save, kind) {
    if (save.tokens < PACK_COST) {
        return [];
    }

    save.tokens -= PACK_COST;
    return openPack(save, Array(PACK_SIZE).fill(kind));
}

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

// Moves you to the next belt and gives you a free pack from it
function promote(save) {
    const progress = beltProgress(save);

    if (!progress.ready) {
        return [];
    }

    save.belt = progress.next;
    return openPack(save, dailyKinds(), true);
}

// ---------- Scrapping ----------

const scrapValue = (copy) => VERSION_TOKENS[copy.version];

// Destroys the copies for good and gives tokens. Their numbers are never used again.
function scrapCopies(save, serials) {
    const doomed = save.copies.filter((copy) => serials.includes(copy.serial));
    const tokens = doomed.reduce((total, copy) => total + scrapValue(copy), 0);

    save.tokens += tokens;
    save.copies = save.copies.filter((copy) => !serials.includes(copy.serial));
    save.deck = save.deck.filter((serial) => !serials.includes(serial));
    save.endingDeck = save.endingDeck.filter((serial) => !serials.includes(serial));

    return tokens;
}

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

getSave();
