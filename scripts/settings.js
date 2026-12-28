function showReveal(title, copies) {
    $("revealTitle").textContent = title;
    $("revealTitle").hidden = false;

    $("settingsReveal").innerHTML = copies.map((copy) => {
        return card(copyView(copy), kindOf(copy), { cls: " reveal" });
    }).join("");
}

function settingsInit() {
    const save = getSave();
    const admin = isAdmin();

    $("settingsMsg").textContent = store.get("jc_msg", "");
    store.set("jc_msg", "");

    $("settingBeltName").textContent = beltName(save.belt);
    $("settingTokens").textContent = save.tokens;
    $("settingCards").textContent = save.copies.length;
    $("settingsBelt").value = save.belt;
    $("adminTools").hidden = !admin;
    $("settingsIntro").textContent = admin
        ? "Testing tools for your save. Changes are saved on the server."
        : "Your account and save settings.";

    identitiesInit();

    sb.auth.getUser().then(({ data }) => {
        $("accountEmail").textContent = data.user ? data.user.email : "";
    });
}

// The testing tools only work for an admin account: the server checks it
async function devAction(name, args) {
    try {
        const data = await rpc(name, args);

        await loadState();
        settingsInit();
        return { ok: true, data };
    } catch (error) {
        $("settingsMsg").textContent = error.message.includes("Admin only")
            ? "The testing tools only work for an admin account."
            : error.message;
        return { ok: false };
    }
}

function rollVersionLocal() {
    let roll = Math.random();

    for (const version of VERSIONS) {
        roll -= VERSION_CHANCE[version];
        if (roll < 0) {
            return version;
        }
    }

    return "normal";
}

function addTokens(amount) {
    devAction("dev_add_tokens", { p_amount: amount });
}

async function giveHolofoil() {
    const picked = rnd(O.filter((item) => item.belt === getSave().belt));
    const result = await devAction("dev_give_cards", { p_card_ids: [picked.id], p_versions: ["holofoil"] });

    if (result.ok) {
        showReveal("Your Holofoil card", result.data);
    }
}

async function giveHolofoilPack() {
    const belt = getSave().belt;
    const kinds = Array.from({ length: 6 }, (_, index) => (index === 0 || Math.random() < 0.25 ? "e" : "o"));
    const ids = kinds.map((kind) => rnd((kind === "o" ? O : E).filter((item) => item.belt === belt)).id);
    const versions = ids.map(() => rollVersionLocal());

    if (!versions.includes("holofoil")) {
        versions[Math.floor(Math.random() * versions.length)] = "holofoil";
    }

    const result = await devAction("dev_give_cards", { p_card_ids: ids, p_versions: versions });

    if (result.ok) {
        showReveal("Your Holofoil pack", result.data);
    }
}

async function giveAllCards() {
    const ids = [...O, ...E].map((item) => item.id);
    const result = await devAction("dev_give_cards", { p_card_ids: ids, p_versions: ids.map(rollVersionLocal) });

    if (result.ok) {
        $("settingsMsg").textContent = `Added ${result.data.length} cards (one copy of every card).`;
    }
}

function setBelt() {
    devAction("dev_set_belt", { p_belt: $("settingsBelt").value });
}

function cancelReset() {
    $("resetConfirm").open = false;
}

async function resetSave() {
    $("resetConfirm").open = false;

    const result = await devAction("dev_reset");

    if (result.ok) {
        $("settingsMsg").textContent = "Account reset. Your starter pack is waiting on the Packs page.";
    }
}

// ---------- Login methods ----------

// Shows "Email and password" if you have it, and every provider that is turned on, with Link / Unlink
async function identitiesInit() {
    const list = $("identityList");
    const { data, error } = await sb.auth.getUserIdentities();

    if (error) {
        list.textContent = error.message;
        return;
    }

    const identities = data.identities;
    const linked = (provider) => identities.some((identity) => identity.provider === provider);
    const canUnlink = identities.length >= 2;
    const rows = [];

    if (linked("email")) {
        rows.push(`<div class="identity-row"><span>Email and password</span><span>Linked</span></div>`);
    }

    ENABLED_PROVIDERS.forEach((provider) => {
        const name = PROVIDER_NAMES[provider];

        rows.push(linked(provider)
            ? `<div class="identity-row"><span>${name}</span><button class="button" onclick="unlinkProvider('${provider}')" ${canUnlink ? "" : "disabled"}>Unlink</button></div>`
            : `<div class="identity-row"><span>${name}</span><button class="button" onclick="linkProvider('${provider}')">Link</button></div>`);
    });

    list.innerHTML = rows.join("");
}

async function linkProvider(provider) {
    const { error } = await sb.auth.linkIdentity({
        provider,
        options: { redirectTo: new URL("settings.html", window.location.href).href }
    });

    if (error) {
        $("settingsMsg").textContent = error.message;
    }
}

async function unlinkProvider(provider) {
    const { data } = await sb.auth.getUserIdentities();
    const identity = data.identities.find((item) => item.provider === provider);
    const { error } = await sb.auth.unlinkIdentity(identity);

    $("settingsMsg").textContent = error ? error.message : PROVIDER_NAMES[provider] + " was unlinked.";
    identitiesInit();
}

if (!window.SPA) {
    startPage(settingsInit);
}
