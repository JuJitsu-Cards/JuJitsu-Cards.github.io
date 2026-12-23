// Deck page: the page itself is in deck.html, this file draws the cards and handles picking.

// Which belt tab is open for the openers and for the endings
let openerBelt = "yellow";
let endingBelt = "yellow";

const sumOf = (items, getValue) => items.reduce((total, item) => total + getValue(item), 0);

function deckInit() {
    const scrollY = window.scrollY;
    const pickedOpeners = deckIds();
    const pickedEndings = deckEndingIds();

    $("deckMsg").textContent = store.get("jc_msg", "");
    store.set("jc_msg", "");

    // The HP of this deck (it depends on the highest belt in it)
    $("deckHp").textContent = pickedOpeners.length
        ? "Your HP with this deck: " + deckHp(pickedOpeners.map((id) => OPENERS_BY_ID[id]))
        : "";

    $("deckCount").textContent = pickedOpeners.length;
    $("endingCount").textContent = pickedEndings.length;

    // Names of the picked cards, so you can see them whichever tab is open
    $("openerSummary").textContent = pickedOpeners.map((id) => OPENERS_BY_ID[id].n).join(" · ");
    $("endingSummary").textContent = pickedEndings.map((id) => ENDINGS_BY_ID[id].n).join(" · ");

    document.querySelectorAll("#openerTabs .tab").forEach((tab) => {
        tab.classList.toggle("active", tab.dataset.belt === openerBelt);
    });

    document.querySelectorAll("#endingTabs .tab").forEach((tab) => {
        tab.classList.toggle("active", tab.dataset.belt === endingBelt);
    });

    $("deckOpeners").innerHTML = O.filter((opener) => opener.belt === openerBelt).map((opener) => {
        return card(opener, "o", {
            tag: "button",
            cls: pickedOpeners.includes(opener.id) ? " selected" : "",
            attr: `onclick="pick('${opener.id}')"`
        });
    }).join("");

    $("deckEndings").innerHTML = E.filter((ending) => ending.belt === endingBelt).map((ending) => {
        return card(ending, "e", {
            tag: "button",
            cls: pickedEndings.includes(ending.id) ? " selected" : "",
            attr: `onclick="pickEnding('${ending.id}')"`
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

// Adds the card if it is not picked yet, removes it if it is
function togglePick(storeKey, currentIds, id, kindName) {
    let ids = [...currentIds];

    if (ids.includes(id)) {
        ids = ids.filter((item) => item !== id);
    } else if (ids.length < 5) {
        ids.push(id);
    } else {
        store.set("jc_msg", `Your deck already has 5 ${kindName}. Tap a picked card to remove it first.`);
    }

    store.set(storeKey, ids);
    deckInit();
}

function pick(id) {
    togglePick("jc_deck", deckIds(), id, "openers");
}

function pickEnding(id) {
    togglePick("jc_endings", deckEndingIds(), id, "endings");
}

function rand() {
    store.set("jc_deck", shuf(O).slice(0, 5).map((opener) => opener.id));
    store.set("jc_endings", shuf(E).slice(0, 5).map((ending) => ending.id));
    deckInit();
}

// The best 5 openers: either the best 5 of one belt (they get Style x2),
// or the best 5 of all cards (no bonus), whichever deals more damage
function strongestOpeners() {
    let best = null;

    BELTS.forEach((belt) => {
        const top = O.filter((opener) => opener.belt === belt)
            .sort((a, b) => score(b) - score(a))
            .slice(0, 5);
        const total = sumOf(top, (opener) => score(opener));

        if (!best || total > best.total) {
            best = { total, cards: top };
        }
    });

    const mixed = [...O].sort((a, b) => score(b, false) - score(a, false)).slice(0, 5);
    const mixedTotal = sumOf(mixed, (opener) => score(opener, false));

    return mixedTotal > best.total ? mixed : best.cards;
}

function strong() {
    const strongestEndings = [...E].sort((a, b) => score(b, false) - score(a, false)).slice(0, 5);

    store.set("jc_deck", strongestOpeners().map((opener) => opener.id));
    store.set("jc_endings", strongestEndings.map((ending) => ending.id));
    deckInit();
}

if (!window.SPA) {
    deckInit();
}