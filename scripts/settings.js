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

    $("settingsMsg").textContent = store.get("jc_msg", "");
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
    $("settingsIntro").textContent = admin
        ? "Your account, your save, and a few extra tools."
        : "Your account and save settings.";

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
        $("settingsMsg").textContent = "Account reset. Your starter pack is waiting on the Packs page.";
    }
}

// ---------- Login methods ----------

const providerIcon = (provider) => {
    const icons = {
        email: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="18" width="18" fill="currentColor" aria-hidden="true"><path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2Zm0 4-8 5-8-5V6l8 5 8-5v2Z"/></svg>',
        google: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="18" width="18" fill="currentColor" aria-hidden="true"><path d="M21.35 11.1h-9.17v2.98h5.27c-.23 1.5-1.77 4.4-5.27 4.4a6.1 6.1 0 0 1 0-12.2c1.74 0 2.91.74 3.58 1.38l2.44-2.35C16.63 3.83 14.7 3 12.18 3a9.18 9.18 0 1 0 0 18.36c5.3 0 8.82-3.73 8.82-8.98 0-.6-.07-1.06-.15-1.28Z"/></svg>',
        github: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="18" width="18" fill="currentColor" aria-hidden="true"><path d="M12 2A10 10 0 0 0 8.84 21.5c.5.08.66-.22.66-.48v-1.7c-2.78.61-3.37-1.18-3.37-1.18-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.04 1.53 1.04.9 1.53 2.36 1.09 2.94.83.09-.65.35-1.09.64-1.34-2.22-.25-4.55-1.11-4.55-4.95 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02A9.56 9.56 0 0 1 12 6.8c.85 0 1.7.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.85-2.34 4.7-4.57 4.95.36.31.68.92.68 1.85v2.74c0 .26.16.57.67.48A10 10 0 0 0 12 2Z"/></svg>',
        discord: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="18" width="18" fill="currentColor" aria-hidden="true"><path d="M19.54 4.85A19.8 19.8 0 0 0 14.68 3c-.22.4-.46.93-.63 1.34a18.27 18.27 0 0 0-4.1 0A12.5 12.5 0 0 0 9.32 3c-1.7.3-3.34.92-4.86 1.85C1.4 9.44.57 13.91 1 18.32A19.9 19.9 0 0 0 7.07 21c.49-.66.92-1.36 1.29-2.1-.71-.26-1.39-.59-2.03-.97.17-.12.34-.25.5-.39 3.92 1.81 8.17 1.81 12.04 0 .17.14.33.27.5.39-.64.38-1.32.71-2.03.97.37.74.8 1.44 1.29 2.1A19.9 19.9 0 0 0 23 18.32c.5-5.11-.86-9.54-3.46-13.47ZM8.52 15.62c-1.18 0-2.15-1.07-2.15-2.38 0-1.31.95-2.39 2.15-2.39 1.2 0 2.17 1.08 2.15 2.39 0 1.31-.95 2.38-2.15 2.38Zm6.96 0c-1.18 0-2.15-1.07-2.15-2.38 0-1.31.95-2.39 2.15-2.39 1.2 0 2.17 1.08 2.15 2.39 0 1.31-.94 2.38-2.15 2.38Z"/></svg>'
    };

    return icons[provider] || `<span class="provider-letter">${(PROVIDER_NAMES[provider] || provider).charAt(0)}</span>`;
};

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
