const EXAMPLE_MESSAGE = "You have been a bit silly with your tokens. Please be more careful.";

function testSettingsMsg() {
    setPageMsg("settingsMsg", EXAMPLE_MESSAGE);
}

function showReveal(title, copies) {
    $("revealTitle").textContent = title;
    $("revealHint").hidden = true;
    renderCards($("settingsReveal"), copies);
}

function settingsInit() {
    const save = getSave();
    const admin = isAdmin();

    setPageMsg("settingsMsg", store.get("jc_msg", ""));
    store.set("jc_msg", "");

    $("settingBeltName").textContent = beltName(save.belt);
    $("settingBeltStat").textContent = beltName(save.belt);
    $("settingTokens").textContent = save.tokens;
    $("settingCards").textContent = save.copies.length;
    $("settingsBelt").value = save.belt;
    $("adminTools").hidden = !admin;
    identitiesInit();

    sb.auth.getUser().then(({ data }) => {
        const email = data.user ? data.user.email : "";
        $("accountEmail").textContent = email;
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
        setPageMsg("settingsMsg", error.message.includes("Admin only")
            ? "The testing tools only work for an admin account."
            : error.message);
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

async function giveCardVersion(version) {
    const picked = rnd(O.filter((item) => item.belt === getSave().belt));
    const result = await devAction("dev_give_cards", { p_card_ids: [picked.id], p_versions: [version] });

    if (result.ok) {
        showReveal("Your " + VERSION_LABEL[version] + " card", result.data);
    }
}

async function giveAllCards() {
    const ids = [...O, ...E].map((item) => item.id);
    const result = await devAction("dev_give_cards", { p_card_ids: ids, p_versions: ids.map(rollVersionLocal) });

    if (result.ok) {
        setPageMsg("settingsMsg", `Added ${result.data.length} cards (one copy of every card).`);
        $("revealHint").hidden = false;
    }
}

function setBelt() {
    devAction("dev_set_belt", { p_belt: $("settingsBelt").value });
}

async function resetSave() {
    $("resetConfirm").open = false;

    const result = await devAction("dev_reset");

    if (result.ok) {
        setPageMsg("settingsMsg", "Account reset. Your starter pack is waiting on the Packs page.");
    }
}

// ---------- Login methods ----------

// The rows, icons and Link / Unlink states are in settings.html and driven by these attributes
async function identitiesInit() {
    const { data, error } = await sb.auth.getUserIdentities();

    if (error) {
        setPageMsg("settingsMsg", error.message);
        return;
    }

    const providers = data.identities.map((identity) => identity.provider);
    document.documentElement.dataset.identities = providers.join(" ");

    document.querySelectorAll("#identityList .identity-row").forEach((row) => {
        row.toggleAttribute("data-linked", providers.includes(row.dataset.provider));
    });
    document.querySelectorAll("#identityList .identity-action.unlink").forEach((button) => {
        button.disabled = providers.length < 2;
    });
}

async function linkProvider(provider) {
    const { error } = await sb.auth.linkIdentity({
        provider,
        options: { redirectTo: new URL("settings.html", window.location.href).href }
    });

    if (error) {
        setPageMsg("settingsMsg", error.message);
    }
}

async function unlinkProvider(provider) {
    const { data } = await sb.auth.getUserIdentities();
    const identity = data.identities.find((item) => item.provider === provider);
    const { error } = await sb.auth.unlinkIdentity(identity);

    const name = document.querySelector(`#identityList [data-provider="${provider}"] .identity-name`).textContent;
    setPageMsg("settingsMsg", error ? error.message : name + " was unlinked.");
    identitiesInit();
}

startPage(settingsInit);
