// Scrap page: the page itself is in scrap.html, this file shows your cards and scraps the ones you pick.

const selectedSerials = new Set();

function beltLabel(belt) {
    return typeof beltName === "function" ? beltName(belt) : belt;
}

function scrapCardHtml(copy) {
    return card(copyView(copy), kindOf(copy), {
        tag: "button",
        attr: `onclick="toggleScrap(${copy.serial})" data-serial="${copy.serial}"`
    });
}

function syncCardBadge(node, inDeck) {
    const art = node.querySelector(".art");
    let badge = art.querySelector(".badge");

    if (inDeck) {
        if (!badge) {
            badge = document.createElement("span");
            badge.className = "badge";
            art.appendChild(badge);
        }
        badge.textContent = "In deck";
    } else if (badge) {
        badge.remove();
    }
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

    const inDeck = [...save.deck, ...save.endingDeck];
    const specs = [
        {
            id: "scrap-extras",
            title: "Extra copies",
            empty: "You have no extra copies. Extra copies are the cards you own more than once, except the best one.",
            copies: extraCopies(save).sort(copySorter())
        },
        ...BELTS.map((belt) => ({
            id: `scrap-${belt}`,
            title: beltLabel(belt),
            empty: "You don't own any cards of this belt yet.",
            copies: save.copies
                .filter((copy) => cardOf(copy).belt === belt)
                .sort(copySorter())
        }))
    ];

    renderSections(
        $("scrapCards"),
        specs,
        scrapCardHtml,
        (node, copy) => {
            node.classList.toggle("selected", selectedSerials.has(copy.serial));
            syncCardBadge(node, inDeck.includes(copy.serial));
        }
    );
    scrapStatus(save);
    refreshScrapSearch();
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

let scrapQuery = "";

const refreshScrapSearch = () => applyCardSearch("scrapCards", scrapQuery);

function initScrapSearch() {
    $("scrapSearch").addEventListener("input", (event) => {
        scrapQuery = event.target.value;
        refreshScrapSearch();
    });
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

async function confirmScrap() {
    const serials = [...selectedSerials];

    try {
        const tokens = await scrapCopies(serials);

        selectedSerials.clear();
        store.set("jc_msg", `Scrapped ${serials.length} card${serials.length === 1 ? "" : "s"} for ${tokens} tokens. ` +
            serials.map((serial) => "#" + serial).join(", ") + (serials.length === 1 ? " is" : " are") + " gone forever.");
    } catch (error) {
        store.set("jc_msg", error.message);
    }

    scrapInit();
}

if (!window.SPA) {
    initSortControls(scrapInit);
    initScrapSearch();
    startPage(scrapInit);
}
