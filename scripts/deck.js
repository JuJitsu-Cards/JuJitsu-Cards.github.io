// Deck page: the page itself is in deck.html, this file draws your cards and handles picking.
// A deck holds numbered copies you own: 5 openers and up to 5 endings.

const sumOf = (items, getValue) => items.reduce((total, item) => total + getValue(item), 0);

function beltLabel(belt) {
    return typeof beltName === "function" ? beltName(belt) : belt;
}

function deckSections(save, kind, listName, pickFn, idPrefix) {
    return BELTS.map((belt) => ({
        id: `${idPrefix}-${belt}`,
        title: beltLabel(belt),
        empty: `You don't own any ${kind === "o" ? "openers" : "endings"} of this belt yet.`,
        copies: save.copies
            .filter((copy) => kindOf(copy) === kind && cardOf(copy).belt === belt)
            .sort(copySorter())
    }));
}

function deckCardHtml(copy, kind, pickFn) {
    return card(copyView(copy), kind, {
        tag: "button",
        attr: `onclick="${pickFn}(${copy.serial})" data-serial="${copy.serial}"`
    });
}

function pickedCard(save, copy, listName) {
    return save[listName].includes(copy.serial);
}

function deckStatus(save) {
    const pickedOpeners = deckCopies(save, "deck");
    const pickedEndings = deckCopies(save, "endingDeck");

    $("deckMsg").textContent = store.get("jc_msg", "");
    store.set("jc_msg", "");

    // The HP of this deck (it depends on the highest belt in it)
    $("deckHp").textContent = pickedOpeners.length
        ? "Your HP with this deck: " + deckHp(pickedOpeners.map(cardOf))
        : "";

    $("deckCount").textContent = pickedOpeners.length;
    $("endingCount").textContent = pickedEndings.length;

    // Names of the picked cards, so you can see them whichever tab is open
    $("openerSummary").textContent = pickedOpeners.map((copy) => cardOf(copy).n + " #" + copy.serial).join(" · ");
    $("endingSummary").textContent = pickedEndings.map((copy) => cardOf(copy).n + " #" + copy.serial).join(" · ");
}

function syncDeckSelection() {
    const save = getSave();
    deckStatus(save);

    document.querySelectorAll("#deckOpeners .card").forEach((el) => {
        el.classList.toggle("selected", save.deck.includes(Number(el.dataset.serial)));
    });

    document.querySelectorAll("#deckEndings .card").forEach((el) => {
        el.classList.toggle("selected", save.endingDeck.includes(Number(el.dataset.serial)));
    });
}

function deckInit() {
    const scrollY = window.scrollY;
    const save = getSave();

    // Forget copies that are not yours any more
    save.deck = deckCopies(save, "deck").map((copy) => copy.serial);
    save.endingDeck = deckCopies(save, "endingDeck").map((copy) => copy.serial);

    deckStatus(save);

    renderSections(
        $("deckOpeners"),
        deckSections(save, "o", "deck", "pick", "openers"),
        (copy) => deckCardHtml(copy, "o", "pick"),
        (node, copy) => node.classList.toggle("selected", pickedCard(save, copy, "deck"))
    );
    renderSections(
        $("deckEndings"),
        deckSections(save, "e", "endingDeck", "pickEnding", "endings"),
        (copy) => deckCardHtml(copy, "e", "pickEnding"),
        (node, copy) => node.classList.toggle("selected", pickedCard(save, copy, "endingDeck"))
    );

    refreshDeckSearch();
    window.scrollTo(0, scrollY);
}

// Adds the copy if it is not picked yet, removes it if it is.
// You cannot have two copies of the same card in one deck.
function togglePick(listName, serial, kindName) {
    const save = getSave();
    const copy = copyBySerial(save, serial);
    const picked = deckCopies(save, listName);

    if (save[listName].includes(serial)) {
        save[listName] = save[listName].filter((item) => item !== serial);
    } else if (picked.length >= 5) {
        store.set("jc_msg", `Your deck already has 5 ${kindName}. Tap a picked card to remove it first.`);
    } else if (picked.some((other) => other.cardId === copy.cardId)) {
        store.set("jc_msg", `${cardOf(copy).n} is already in your deck (as another copy).`);
    } else {
        save[listName].push(serial);
    }

    writeSave(save);
    syncDeckSelection();
}

function pick(serial) {
    togglePick("deck", serial, "openers");
}

function pickEnding(serial) {
    togglePick("endingDeck", serial, "endings");
}

const ownedOf = (save, kind) => bestCopyPerCard(save.copies.filter((copy) => kindOf(copy) === kind));

let deckQuery = "";

const refreshDeckSearch = () => applyCardSearch(["deckOpeners", "deckEndings"], deckQuery);

function initDeckSearch() {
    $("deckSearch").addEventListener("input", (event) => {
        deckQuery = event.target.value;
        refreshDeckSearch();
    });
}

function clearDeck() {
    const save = getSave();

    save.deck = [];
    save.endingDeck = [];

    writeSave(save);
    syncDeckSelection();
}

// The best 5 openers from a pool: either the best 5 of one belt (they get Style x2),
// or the best 5 of all cards in the pool (no bonus), whichever deals more damage
function strongestOpeners(owned) {
    const scoreOf = (copy, withBonus) => score(cardOf(copy), withBonus);
    let best = null;

    BELTS.forEach((belt) => {
        const top = owned
            .filter((copy) => cardOf(copy).belt === belt)
            .sort((a, b) => scoreOf(b, true) - scoreOf(a, true))
            .slice(0, 5);
        const total = sumOf(top, (copy) => scoreOf(copy, true));

        if (top.length === 5 && (!best || total > best.total)) {
            best = { total, copies: top };
        }
    });

    const mixed = [...owned].sort((a, b) => scoreOf(b, false) - scoreOf(a, false)).slice(0, 5);
    const mixedTotal = sumOf(mixed, (copy) => scoreOf(copy, false));

    return !best || mixedTotal > best.total ? mixed : best.copies;
}

function strong() {
    const save = getSave();
    const visibleOpeners = ownedOf(save, "o").filter((copy) => matchesCardQuery(copy, deckQuery));
    const visibleEndings = ownedOf(save, "e").filter((copy) => matchesCardQuery(copy, deckQuery));

    if (!visibleOpeners.length && !visibleEndings.length) {
        store.set("jc_msg", "No cards match your search.");
        deckStatus(save);
        return;
    }

    if (visibleOpeners.length) {
        save.deck = strongestOpeners(visibleOpeners).map((copy) => copy.serial);
    }
    if (visibleEndings.length) {
        save.endingDeck = [...visibleEndings]
            .sort((a, b) => score(cardOf(b), false) - score(cardOf(a), false))
            .slice(0, 5)
            .map((copy) => copy.serial);
    }

    writeSave(save);
    deckInit();
}

if (!window.SPA) {
    initSortControls(deckInit);
    initDeckSearch();
    startPage(deckInit);
}
