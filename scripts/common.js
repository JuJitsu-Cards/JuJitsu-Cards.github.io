const $ = (id) => document.getElementById(id);

const pc = (value) => Math.round(value * 100) + "%";

const rnd = (items) => items[Math.floor(Math.random() * items.length)];

const shuf = (items) => {
    return items
        .map((item) => [Math.random(), item])
        .sort((a, b) => a[0] - b[0])
        .map((entry) => entry[1]);
};

// Average damage of a card. Works for openers and endings.
// withBonus = true counts the Style x2 bonus of a deck made of one belt.
const score = (item, withBonus = true) => {
    const style = withBonus ? Math.min(1, item.s * 2) : item.s;
    return item.e * item.i * (1 + style / 2);
};

function go(page) {
    if (window.SPA) {
        location.hash = page;
        return;
    }

    const fileName = page === "menu" ? "index" : page;
    location.href = fileName + ".html";
}

const mem = {};

const store = {
    get(key, fallback) {
        try {
            const value = localStorage.getItem(key);
            if (value !== null) {
                return JSON.parse(value);
            }
        } catch (error) {
            // Simply Ignore
        }

        return key in mem ? mem[key] : fallback;
    },

    set(key, value) {
        mem[key] = value;

        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (error) {
            // Simply Ignore
        }
    }
};

// Decks are saved as card ids (for example "yellow-03" or "ending-02").
// Older saves used a position number: those were all yellow cards, so they are converted.
const oldIndexToId = (value) => {
    return typeof value === "number" ? "yellow-" + String(value + 1).padStart(2, "0") : value;
};

const deckIds = () => {
    return store.get("jc_deck", []).map(oldIndexToId).filter((id) => OPENERS_BY_ID[id]);
};

const deckEndingIds = () => {
    return store.get("jc_endings", []).filter((id) => ENDINGS_BY_ID[id]);
};

function bad(opener, ending) {
    if (opener.en !== "N" && opener.en === ending.t) {
        return "Already ends with a " + TN[opener.en].toLowerCase();
    }

    if (ending.f === "S" && opener.po !== "S") {
        return "Needs opponent standing";
    }

    if (ending.f === "G" && opener.po !== "G") {
        return "Needs opponent on the ground";
    }

    return "";
}

function card(cardData, kind, options = {}) {
    const isEnding = kind === "e";
    const tagName = options.tag || "div";

    const stat = (label, value, scale) => {
        const width = Math.min(100, Math.round(value * scale * 100));
        return `
            <div class="stat">
                <span>${label}</span>
                <i><b style="width:${width}%"></b></i>
                <em>${pc(value)}</em>
            </div>
        `;
    };

    const tag = isEnding
        ? `Ending · ${TN[cardData.t]} · from ${FN[cardData.f]}`
        : `Opener · ends: ${TN[cardData.en]} · leaves: ${cardData.po === "S" ? "Standing" : "Ground"}`;

    const note = options.note ? `<div class="tag">✗ ${options.note}</div>` : "";
    const attr = options.attr ? ` ${options.attr}` : "";
    const beltClass = isEnding ? "" : ` belt-${cardData.belt}`;
    const className = `card${isEnding ? " ending" : beltClass}${options.cls || ""}`;

    return `
        <${tagName} class="${className}"${attr}>
            <h3>${cardData.n}</h3>
            <div class="art">${isEnding ? IC[cardData.t] : "🥋"}</div>
            <div class="tag">${options.tagText || tag}</div>
            ${stat("EFF", cardData.e, 1)}
            ${stat("STY", cardData.s, 2)}
            ${stat("IMP", cardData.i, isEnding ? 6 : 2.5)}
            ${note}
        </${tagName}>
    `;
}

// Starting HP of a deck: the HP of the highest belt among its openers
const deckHp = (openers) => {
    const highest = Math.max(...openers.map((opener) => BELTS.indexOf(opener.belt)));
    return BELT_HP[BELTS[highest]];
};
