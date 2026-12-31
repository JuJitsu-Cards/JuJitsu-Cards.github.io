const EXAMPLE_MESSAGE = "You have been a bit silly with your tokens. Please be more careful.";

function testSettingsMsg() {
    setPageMsg("settingsMsg", EXAMPLE_MESSAGE);
}

function showReveal(title, copies) {
    $("revealTitle").textContent = title;
    const hint = $("revealHint");
    if (hint) {
        hint.hidden = true;
    }

    $("settingsReveal").innerHTML = copies.map((copy) => {
        return card(copyView(copy), kindOf(copy), { cls: " reveal" });
    }).join("");
}

function settingsInit() {
    const save = getSave();
    const admin = isAdmin();

    setPageMsg("settingsMsg", store.get("jc_msg", ""));
    store.set("jc_msg", "");

    $("settingBeltName").textContent = beltName(save.belt);
    const beltStat = $("settingBeltStat");
    if (beltStat) {
        beltStat.textContent = beltName(save.belt);
    }
    $("settingTokens").textContent = save.tokens;
    $("settingCards").textContent = save.copies.length;
    $("settingsBelt").value = save.belt;
    $("adminTools").hidden = !admin;
    const intro = $("settingsIntro");
    if (intro) {
        intro.textContent = admin
            ? "Your account, your save, and a few extra tools."
            : "Your account and save settings.";
    }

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

function cancelReset() {
    $("resetConfirm").open = false;
}

async function resetSave() {
    $("resetConfirm").open = false;

    const result = await devAction("dev_reset");

    if (result.ok) {
        setPageMsg("settingsMsg", "Account reset. Your starter pack is waiting on the Packs page.");
    }
}

// ---------- Login methods ----------

function renderIdentityRow(name, provider, linked, canUnlink) {
    const status = linked
        ? '<span class="identity-status linked">Linked</span>'
        : '<span class="identity-status">Not linked</span>';
    const action = provider === "email"
        ? '<span class="identity-fixed">Primary</span>'
        : linked
            ? `<button class="button identity-action" onclick="unlinkProvider('${provider}')" ${canUnlink ? "" : "disabled"}>Unlink</button>`
            : `<button class="button identity-action" onclick="linkProvider('${provider}')">Link</button>`;

    return `
        <div class="identity-row">
            <div class="identity-main">
                <span class="identity-icon">${providerIcon(provider)}</span>
                <div class="identity-text">
                    <span class="identity-name">${name}</span>
                    ${status}
                </div>
            </div>
            ${action}
        </div>
    `;
}

// Shows "Email" if you have it, and every provider that is turned on, with Link / Unlink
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
        rows.push(renderIdentityRow("Email", "email", true, false));
    }

    ENABLED_PROVIDERS.forEach((provider) => {
        const name = PROVIDER_NAMES[provider];
        rows.push(renderIdentityRow(name, provider, linked(provider), canUnlink));
    });

    list.innerHTML = rows.join("");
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

    setPageMsg("settingsMsg", error ? error.message : PROVIDER_NAMES[provider] + " was unlinked.");
    identitiesInit();
}

if (!window.SPA) {
    startPage(settingsInit);
}
