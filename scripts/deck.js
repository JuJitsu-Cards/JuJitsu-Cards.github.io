// Deck page: the page itself is in deck.html, this file draws your cards and handles picking.
// A deck holds numbered copies you own: 5 openers and up to 5 endings.

// Which belt tab is open for the openers and for the endings
let openerBelt = "yellow";
let endingBelt = "yellow";

const sumOf = (items, getValue) => items.reduce((total, item) => total + getValue(item), 0);

// Your copies of one kind and belt, in the same order as the card list
function ownedCopies(save, kind, belt) {
    return save.copies
        .filter((copy) => kindOf(copy) === kind && cardOf(copy).belt === belt)
        .sort(copySorter());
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

    document.querySelectorAll("#openerTabs .tab").forEach((tab) => {
        tab.classList.toggle("active", tab.dataset.belt === openerBelt);
    });

    document.querySelectorAll("#endingTabs .tab").forEach((tab) => {
        tab.classList.toggle("active", tab.dataset.belt === endingBelt);
    });

    const openers = ownedCopies(save, "o", openerBelt);
    const endings = ownedCopies(save, "e", endingBelt);

    $("openerEmpty").hidden = openers.length > 0;
    $("endingEmpty").hidden = endings.length > 0;

    $("deckOpeners").innerHTML = openers.map((copy) => {
        return card(copyView(copy), "o", {
            tag: "button",
            cls: pickedCard(save, copy, "deck") ? " selected" : "",
            attr: `onclick="pick(${copy.serial})" data-serial="${copy.serial}"`
        });
    }).join("");

    $("deckEndings").innerHTML = endings.map((copy) => {
        return card(copyView(copy), "e", {
            tag: "button",
            cls: pickedCard(save, copy, "endingDeck") ? " selected" : "",
            attr: `onclick="pickEnding(${copy.serial})" data-serial="${copy.serial}"`
        });
    }).join("");

    window.scrollTo(0, scrollY);
}

function showBelt(kind, belt) {
    if (kind === "openers") {
        openerBelt = belt;
    } else {
        endingBelt = belt;
    }

    deckInit();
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

function rand() {
    const save = getSave();

    save.deck = shuf(ownedOf(save, "o")).slice(0, 5).map((copy) => copy.serial);
    save.endingDeck = shuf(ownedOf(save, "e")).slice(0, 5).map((copy) => copy.serial);

    writeSave(save);
    deckInit();
}

// The best 5 openers you own: either the best 5 of one belt (they get Style x2),
// or the best 5 of all your cards (no bonus), whichever deals more damage
function strongestOpeners(save) {
    const owned = ownedOf(save, "o");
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
    const strongestEndings = [...ownedOf(save, "e")]
        .sort((a, b) => score(cardOf(b), false) - score(cardOf(a), false))
        .slice(0, 5);

    save.deck = strongestOpeners(save).map((copy) => copy.serial);
    save.endingDeck = strongestEndings.map((copy) => copy.serial);

    writeSave(save);
    deckInit();
}

if (!window.SPA) {
    initSortControls(deckInit);
    deckInit();
}
