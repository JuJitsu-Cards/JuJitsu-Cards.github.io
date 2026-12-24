// Packs page: the page itself is in packs.html, this file fills it in and opens the packs.

// Shows the cards you just got, with their numbers
function showReveal(title, copies) {
    $("revealTitle").textContent = title;
    $("revealTitle").hidden = false;

    $("reveal").innerHTML = copies.map((copy) => {
        return card(copyView(copy), kindOf(copy), { cls: " reveal" });
    }).join("");
}

function hoursAndMinutes(milliseconds) {
    const totalMinutes = Math.ceil(milliseconds / 60000);
    return Math.floor(totalMinutes / 60) + "h " + (totalMinutes % 60) + "m";
}

function packsInit() {
    const save = getSave();
    const progress = beltProgress(save);

    $("packMsg").textContent = store.get("jc_msg", "");
    store.set("jc_msg", "");

    $("beltName").textContent = beltName(save.belt);
    $("tokenCount").textContent = save.tokens;
    $("cardCount").textContent = save.copies.length;

    // Daily pack
    const dailyReady = canOpenDaily(save);
    $("dailyButton").disabled = !dailyReady;
    $("dailyText").textContent = dailyReady
        ? "Your free daily pack is ready: 6 cards, and at least one of them is an ending."
        : "You already opened today's pack. The next one is ready in " + hoursAndMinutes(msUntilTomorrow()) + ".";

    // Buying packs
    $("buyOpenerButton").disabled = save.tokens < PACK_COST;
    $("buyEndingButton").disabled = save.tokens < PACK_COST;

    // Promotion
    if (!progress.next) {
        $("promotionText").textContent = "You have reached the last belt.";
    } else {
        $("promotionText").textContent =
            `${beltName(save.belt)} belt: you own ${progress.owned} of the ${progress.total} openers. ` +
            `Own ${progress.need} to be promoted to ${beltName(progress.next)} belt and get a free pack.`;
    }

    $("promoteButton").hidden = !progress.ready;
    if (progress.ready) {
        $("promoteButton").textContent = "🥋 Get promoted to " + beltName(progress.next) + " belt";
    }

    // The starter pack is shown until it is opened
    $("starterSection").hidden = !save.starterReady;
}

function openStarter() {
    const save = getSave();
    const copies = openStarterPack(save);

    writeSave(save);
    packsInit();

    if (copies.length) {
        showReveal("Your starter pack", copies);
    }
}

function openDaily() {
    const save = getSave();
    const copies = openDailyPack(save);

    writeSave(save);
    packsInit();

    if (copies.length) {
        showReveal("Your daily pack", copies);
    }
}

function buy(kind) {
    const save = getSave();
    const copies = buyPack(save, kind);

    writeSave(save);
    packsInit();

    if (copies.length) {
        showReveal(kind === "o" ? "Your Opener Pack" : "Your Ending Pack", copies);
    }
}

function promoteNow() {
    const save = getSave();
    const copies = promote(save);

    writeSave(save);
    packsInit();

    if (copies.length) {
        showReveal("You are now " + beltName(save.belt) + " belt! Here is your free pack", copies);
    }
}

if (!window.SPA) {
    packsInit();
}
