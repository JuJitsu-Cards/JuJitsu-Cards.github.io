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

const applyBeltAccent = (belt) => {
    document.documentElement.dataset.belt = belt;
};

const SORT_KEYS = {
    name: (copy) => cardOf(copy).n,
    id: (copy) => copy.serial,
    e: (copy) => cardOf(copy).e,
    s: (copy) => cardOf(copy).s,
    i: (copy) => cardOf(copy).i,
    score: (copy) => score(cardOf(copy)),
    rarity: (copy) => Math.max(0, VERSIONS.indexOf(copy.version))
};

const getSort = () => {
    const saved = store.get("jc_sort", { key: "name", dir: 1 });
    return {
        key: saved && saved.key in SORT_KEYS ? saved.key : "name",
        dir: saved && saved.dir === -1 ? -1 : 1
    };
};

const setSort = (key, dir) => {
    store.set("jc_sort", {
        key: key in SORT_KEYS ? key : "name",
        dir: dir === -1 ? -1 : 1
    });
    syncSortControls();
};

const copySorter = () => {
    const { key, dir } = getSort();
    const value = SORT_KEYS[key];

    return (a, b) => {
        const ca = cardOf(a);
        const cb = cardOf(b);
        const belt = BELTS.indexOf(ca.belt) - BELTS.indexOf(cb.belt);
        if (belt) return belt;

        const va = value(a);
        const vb = value(b);
        const cmp = typeof va === "string"
            ? va.localeCompare(vb, undefined, { sensitivity: "base", numeric: true })
            : va - vb;

        return cmp * dir || a.serial - b.serial;
    };
};

const syncSortControls = () => {
    const { key, dir } = getSort();

    document.querySelectorAll("[data-sort-select]").forEach((el) => {
        el.value = key;
    });

    document.querySelectorAll("[data-sort-dir]").forEach((el) => {
        el.dataset.dir = dir === 1 ? "asc" : "desc";
        el.setAttribute("aria-label", dir === 1 ? "Sort ascending" : "Sort descending");
        el.title = dir === 1 ? "Low to high / A to Z" : "High to low / Z to A";
    });
};

const initSortControls = (onChange) => {
    syncSortControls();

    document.querySelectorAll("[data-sort-select]").forEach((el) => {
        el.addEventListener("change", () => {
            setSort(el.value, getSort().dir);
            onChange();
        });
    });

    document.querySelectorAll("[data-sort-dir]").forEach((el) => {
        el.addEventListener("click", () => {
            const { key, dir } = getSort();
            setSort(key, -dir);
            onChange();
        });
    });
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

    const stat = (label, value) => {
        return `
            <div class="stat" data-stat="${label}">
                <span>${label}</span>
                <i><b style="--v:${value}"></b></i>
                <em>${pc(value)}</em>
            </div>
        `;
    };

    const tag = isEnding
        ? `Ending · ${TN[cardData.t]} · from ${FN[cardData.f]}`
        : `Opener · ends: ${TN[cardData.en]} · leaves: ${cardData.po === "S" ? "Standing" : "Ground"}`;

    const note = options.note ? `<div class="tag">✗ ${options.note}</div>` : "";

    // A copy you own has a number and a version (normal, holographic, foil, holofoil)
    const versionClass = cardData.version && cardData.version !== "normal" ? ` version-${cardData.version}` : "";
    const versionText = versionClass ? " · " + VERSION_LABEL[cardData.version] : "";
    const serial = cardData.serial ? `<span class="serial">#${cardData.serial}${versionText}</span>` : "";
    const badge = options.badge ? `<span class="badge">${options.badge}</span>` : "";
    const attr = options.attr ? ` ${options.attr}` : "";
    const beltClass = isEnding ? "" : ` belt-${cardData.belt}`;
    const className = `card${isEnding ? " ending" : beltClass}${versionClass}${options.cls || ""}`;

    return `
        <${tagName} class="${className}"${attr}>
            <h3>${cardData.n}</h3>
            <div class="art">${isEnding ? IC[cardData.t] : "🥋"}${serial}${badge}</div>
            <div class="tag">${options.tagText || tag}</div>
            ${stat("EFF", cardData.e)}
            ${stat("STY", cardData.s)}
            ${stat("IMP", cardData.i)}
            ${note}
        </${tagName}>
    `;
}

// Starting HP of a deck: the HP of the highest belt among its openers
const deckHp = (openers) => {
    const highest = Math.max(...openers.map((opener) => BELTS.indexOf(opener.belt)));
    return BELT_HP[BELTS[highest]];
};
