function showReveal(title, copies) {
    $("revealTitle").textContent = title;
    $("revealTitle").hidden = false;

    $("settingsReveal").innerHTML = copies.map((copy) => {
        return card(copyView(copy), kindOf(copy), { cls: " reveal" });
    }).join("");
}

function settingsInit() {
    const save = getSave();

    $("settingsMsg").textContent = store.get("jc_msg", "");
    store.set("jc_msg", "");
    $("settingBeltName").textContent = beltName(save.belt);
    $("settingTokens").textContent = save.tokens;
    $("settingCards").textContent = save.copies.length;

    $("settingsBelt").value = save.belt;
}

function addTokens(amount) {
    const save = getSave();
    save.tokens += amount;
    writeSave(save);
    settingsInit();
}

function giveHolofoil() {
    const save = getSave();
    const picked = rnd(O.filter((item) => item.belt === save.belt));
    const copy = addCopy(save, picked, "holofoil");

    writeSave(save);
    settingsInit();
    showReveal("Your Holofoil card", [copy]);
}

function giveHolofoilPack() {
    const save = getSave();
    const copies = openPack(save, dailyKinds());

    if (!copies.some((copy) => copy.version === "holofoil")) {
        rnd(copies).version = "holofoil";
    }

    writeSave(save);
    settingsInit();
    showReveal("Your Holofoil pack", copies);
}

function giveAllCards() {
    const save = getSave();
    const before = save.copies.length;

    [...O, ...E].forEach((item) => {
        addCopy(save, item, rollVersion());
    });

    writeSave(save);
    settingsInit();
    $("settingsMsg").textContent = `Added ${save.copies.length - before} cards (one copy of every card).`;
}

function setBelt() {
    const save = getSave();
    save.belt = $("settingsBelt").value;
    writeSave(save);
    settingsInit();
}

function cancelReset() {
    $("resetConfirm").open = false;
}

function resetSave() {
    store.set(SAVE_KEY, null);
    getSave();
    $("resetConfirm").open = false;
    settingsInit();
    $("settingsMsg").textContent = "Save reset. Your starter pack is waiting on the Packs page.";
}

if (!window.SPA) {
    settingsInit();
}
