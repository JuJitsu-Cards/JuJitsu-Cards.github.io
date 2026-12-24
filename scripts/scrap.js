// Scrap page: the page itself is in scrap.html, this file shows your cards and scraps the ones you pick.

let scrapTab = "extras";        // "extras" or a belt name
const selectedSerials = new Set();

// The copies shown in the open tab
function copiesInTab(save) {
    const copies = scrapTab === "extras"
        ? extraCopies(save)
        : save.copies.filter((copy) => cardOf(copy).belt === scrapTab);

    return copies.sort(copySorter());
}

function selectedCopies(save) {
    return save.copies.filter((copy) => selectedSerials.has(copy.serial));
}

function scrapStatus(save) {
    const chosen = selectedCopies(save);
    const tokens = chosen.reduce((total, copy) => total + scrapValue(copy), 0);

    $("scrapSummary").textContent = chosen.length
        ? `${chosen.length} selected: you would get ${tokens} tokens.`
        : "Tap the cards you want to scrap.";
    $("scrapButton").disabled = chosen.length === 0;
    $("scrapDuplicatesButton").disabled = extraCopies(save).length === 0;
    $("scrapConfirm").hidden = true;
}

function syncScrapSelection() {
    scrapStatus(getSave());

    document.querySelectorAll("#scrapCards .card").forEach((el) => {
        el.classList.toggle("selected", selectedSerials.has(Number(el.dataset.serial)));
    });
}

function scrapInit() {
    const save = getSave();

    // Forget selected copies that do not exist any more
    [...selectedSerials].forEach((serial) => {
        if (!copyBySerial(save, serial)) {
            selectedSerials.delete(serial);
        }
    });

    $("scrapMsg").textContent = store.get("jc_msg", "");
    store.set("jc_msg", "");
    $("scrapTokens").textContent = save.tokens;

    document.querySelectorAll("#scrapTabs .tab").forEach((tab) => {
        tab.classList.toggle("active", tab.dataset.tab === scrapTab);
    });

    const copies = copiesInTab(save);
    const inDeck = [...save.deck, ...save.endingDeck];

    $("scrapEmpty").hidden = copies.length > 0;
    $("scrapEmpty").textContent = scrapTab === "extras"
        ? "You have no extra copies. Extra copies are the cards you own more than once, except the best one."
        : "You don't own any cards of this belt yet.";

    $("scrapCards").innerHTML = copies.map((copy) => {
        return card(copyView(copy), kindOf(copy), {
            tag: "button",
            cls: selectedSerials.has(copy.serial) ? " selected" : "",
            badge: inDeck.includes(copy.serial) ? "In deck" : "",
            attr: `onclick="toggleScrap(${copy.serial})" data-serial="${copy.serial}"`
        });
    }).join("");

    scrapStatus(save);
}

function showTab(tab) {
    scrapTab = tab;
    scrapInit();
}

function toggleScrap(serial) {
    if (selectedSerials.has(serial)) {
        selectedSerials.delete(serial);
    } else {
        selectedSerials.add(serial);
    }

    syncScrapSelection();
}

function clearSelection() {
    selectedSerials.clear();
    syncScrapSelection();
}

function askScrapDuplicates() {
    const duplicates = extraCopies(getSave());

    if (!duplicates.length) {
        store.set("jc_msg", "You have no duplicate cards to scrap.");
        scrapInit();
        return;
    }

    selectedSerials.clear();
    duplicates.forEach((copy) => selectedSerials.add(copy.serial));
    syncScrapSelection();
    askScrap();
}

// Asks "are you sure?" first, because a scrapped card and its number are gone for good
function askScrap() {
    const save = getSave();
    const chosen = selectedCopies(save);
    const tokens = chosen.reduce((total, copy) => total + scrapValue(copy), 0);
    const names = chosen.map((copy) => `${cardOf(copy).n} #${copy.serial}`).join(", ");

    // Cards of which you would have no copy left
    const lastCopies = [...new Set(chosen.map((copy) => copy.cardId))].filter((cardId) => {
        return save.copies.every((copy) => copy.cardId !== cardId || selectedSerials.has(copy.serial));
    });

    const inDeck = chosen.filter((copy) => [...save.deck, ...save.endingDeck].includes(copy.serial));

    let text = `You are about to destroy ${chosen.length} card${chosen.length === 1 ? "" : "s"}: ${names}. ` +
        `Their numbers will never exist again. You get ${tokens} tokens.`;

    if (lastCopies.length) {
        text += " You will no longer own: " + lastCopies.map((cardId) => (OPENERS_BY_ID[cardId] || ENDINGS_BY_ID[cardId]).n).join(", ") + ".";
    }

    if (inDeck.length) {
        text += ` ${inDeck.length} of them ${inDeck.length === 1 ? "is" : "are"} in your deck and will be removed from it.`;
    }

    $("confirmText").textContent = text;
    $("scrapConfirm").hidden = false;
}

function cancelScrap() {
    $("scrapConfirm").hidden = true;
}

function confirmScrap() {
    const save = getSave();
    const serials = [...selectedSerials];
    const tokens = scrapCopies(save, serials);

    writeSave(save);
    selectedSerials.clear();

    store.set("jc_msg", `Scrapped ${serials.length} card${serials.length === 1 ? "" : "s"} for ${tokens} tokens. ` +
        serials.map((serial) => "#" + serial).join(", ") + (serials.length === 1 ? " is" : " are") + " gone forever.");
    scrapInit();
}

if (!window.SPA) {
    initSortControls(scrapInit);
    scrapInit();
}
