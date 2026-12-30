// Talks to the server (Supabase). The server keeps your cards, tokens, belt and deck,
// hands out the serial numbers and runs the rules for packs, buying, scrapping and promotion.
// The key below is the "anon" (public) key. It is meant to be in the website:
// the database rules decide what each player may do. Never put the service_role key here.

const SUPABASE_URL = "https://txgtfawnfbvrarpzvqml.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR4Z3RmYXduZmJ2cmFycHp2cW1sIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgxODk2MzUsImV4cCI6MjExMzc2NTYzNX0.eChZha3hQI-hAPUA9spJ6U5VQA9aJLjlfYReUKQ7VNA";

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// The login providers you have turned on in Supabase (Authentication → Providers).
// Add a provider's id here once it works, and its button appears on the login page and in Settings.
// ids: "discord", "github", "gitlab", "google", "twitch", "x"
const ENABLED_PROVIDERS = ["discord", "github", "gitlab", "google"];

const PROVIDER_NAMES = {
    discord: "Discord",
    facebook: "Facebook",
    github: "GitHub",
    gitlab: "GitLab",
    google: "Google",
    twitch: "Twitch",
    x: "X"
};

// Your save, as the server last told us. The pages read it with getSave().
let STATE = null;

async function rpc(name, args) {
    const { data, error } = await sb.rpc(name, args);

    if (error) {
        throw error;
    }

    return data;
}

// Deck changes are sent one after another, so the last one always wins
let deckSaveChain = Promise.resolve();

// Asks the server whether this account is an admin. The server decides, using the is_admin column
// of your profile. (The profiles table itself is locked, so the site cannot read it directly.)
async function loadAdminFlag() {
    if (!STATE || typeof STATE.is_admin === "boolean") return;

    try {
        STATE.is_admin = (await rpc("is_admin")) === true;
    } catch (error) {
        STATE.is_admin = false;
    }
}

async function loadState() {
    await deckSaveChain;
    await rpc("ensure_profile");
    STATE = await rpc("get_state");
    await loadAdminFlag();
    applyBeltAccent(STATE.belt);
    rememberBelt(STATE.belt);
    return STATE;
}

const isAdmin = () => Boolean(STATE && STATE.is_admin === true);

const getSave = () => STATE;

// So the next page (and the menu, which does not load the save) can use the belt colour at once
function rememberBelt(belt) {
    try {
        localStorage.setItem("jc_belt", belt);
    } catch (error) {
    }
}

// The pages change save.deck and save.endingDeck and call writeSave: only the deck is sent
function writeSave(save) {
    STATE = save;
    applyBeltAccent(save.belt);
    rememberBelt(save.belt);

    const openers = [...save.deck];
    const endings = [...save.endingDeck];

    deckSaveChain = deckSaveChain
        .then(() => rpc("save_deck", { p_openers: openers, p_endings: endings }))
        .catch((error) => store.set("jc_msg", "Could not save your deck: " + error.message));
}

// Every page except the menu starts with this: check the login, load the save, then draw the page
async function startPage(init) {
    const { data } = await sb.auth.getSession();

    if (!data.session) {
        window.location.href = "login.html";
        return;
    }

    // The saved login can belong to an account that was deleted (for example while testing).
    // getUser asks the server, so we notice and log out instead of showing an error.
    const { error: userError } = await sb.auth.getUser();

    if (userError) {
        await logout();
        return;
    }

    try {
        await loadState();
    } catch (error) {
        const message = document.querySelector(".message");
        if (message) {
            message.textContent = "Could not reach the server: " + error.message;
        }
        return;
    }

    init();
}

async function logout() {
    await sb.auth.signOut();
    try {
        localStorage.removeItem("jc_belt");
    } catch (error) {
    }
    window.location.href = "login.html";
}

// ---------- Actions: the server does the work, then we reload your save ----------

const canOpenDaily = (save) => save.dailyReady;
const msUntilTomorrow = () => (STATE ? STATE.secondsToNextDaily * 1000 : 0);

async function openStarterPack() {
    const copies = await rpc("open_starter_pack");
    await loadState();
    return copies;
}

async function openDailyPack() {
    const copies = await rpc("open_daily_pack");
    await loadState();
    return copies;
}

async function buyPack(kind) {
    const copies = await rpc("buy_pack", { p_kind: kind });
    await loadState();
    return copies;
}

async function promote() {
    const copies = await rpc("promote");
    await loadState();
    return copies;
}

async function scrapCopies(serials) {
    const tokens = await rpc("scrap", { p_serials: serials });
    await loadState();
    return tokens;
}
