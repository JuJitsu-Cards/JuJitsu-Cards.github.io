// Scrap page: the page itself is in scrap.html, this file shows your cards and scraps the ones you pick.

const selectedSerials = new Set();

function beltLabel(belt) {
    return typeof beltName === "function" ? beltName(belt) : belt;
}

function beltSection(id, title, content, empty) {
    return `
        <section id="${id}" class="belt-section">
            <h3>${title}</h3>
            ${content ? `<div class="grid">${content}</div>` : `<p class="summary">${empty}</p>`}
        </section>
    `;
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
    const extras = extraCopies(save).sort(copySorter());
    const sections = [
        beltSection(
            "scrap-extras",
            "Extra copies",
            extras.map((copy) => card(copyView(copy), kindOf(copy), {
                tag: "button",
                cls: selectedSerials.has(copy.serial) ? " selected" : "",
                badge: inDeck.includes(copy.serial) ? "In deck" : "",
                attr: `onclick="toggleScrap(${copy.serial})" data-serial="${copy.serial}"`
            })).join(""),
            "You have no extra copies. Extra copies are the cards you own more than once, except the best one."
        )
    ];

    BELTS.forEach((belt) => {
        const copies = save.copies
            .filter((copy) => cardOf(copy).belt === belt)
            .sort(copySorter());

        sections.push(beltSection(
            `scrap-${belt}`,
            beltLabel(belt),
            copies.map((copy) => card(copyView(copy), kindOf(copy), {
                tag: "button",
                cls: selectedSerials.has(copy.serial) ? " selected" : "",
                badge: inDeck.includes(copy.serial) ? "In deck" : "",
                attr: `onclick="toggleScrap(${copy.serial})" data-serial="${copy.serial}"`
            })).join(""),
            "You don't own any cards of this belt yet."
        ));
    });

    $("scrapCards").innerHTML = sections.join("");
    scrapStatus(save);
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
