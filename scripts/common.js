const $ = (id) => document.getElementById(id);

function setPageMsg(id, text) {
    const box = $(id);
    if (!box) return;
    const textEl = box.querySelector(".message-text");
    if (textEl) {
        textEl.textContent = text || "";
    } else {
        box.textContent = text || "";
    }
    box.hidden = !text;
}

function hidePageMsg(id) {
    setPageMsg(id, "");
}

document.addEventListener("error", (event) => {
    const img = event.target;
    if (img instanceof HTMLImageElement && img.classList.contains("art-image")) {
        img.replaceWith(document.createTextNode(img.dataset.fallback || "🥋"));
    }
}, true);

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

const focusSearch = (id) => {
    const input = $(id);
    if (input) {
        input.focus();
        input.scrollIntoView({ behavior: "smooth", block: "center" });
    }
};

const applyCardSearch = (rootIds, query) => {
    const q = query.trim().toLowerCase();
    const roots = Array.isArray(rootIds) ? rootIds : [rootIds];
    const visibleSections = new Set();

    roots.forEach((rootId) => {
        document.querySelectorAll(`#${rootId} .belt-section`).forEach((section) => {
            const cards = [...section.querySelectorAll(".card")];
            let matches = 0;

            cards.forEach((el) => {
                const name = el.querySelector("h3")?.textContent || "";
                const tag = el.querySelector(".tag")?.textContent || "";
                const ok = !q || (name + " " + tag).toLowerCase().includes(q);
                el.hidden = !ok;
                if (ok) matches++;
            });

            const show = !q || matches > 0;
            section.hidden = !show;
            if (show) visibleSections.add(section.id);

            const grid = section.querySelector(".grid");
            const empty = section.querySelector(".summary");
            if (grid && empty) {
                if (!empty.dataset.original) empty.dataset.original = empty.textContent;
                grid.hidden = q && matches === 0;
                empty.hidden = !grid.hidden;
                empty.textContent = grid.hidden ? "No matching cards." : empty.dataset.original;
            }
        });
    });

    document.querySelectorAll(".belt-sidebar .button[href^='#']").forEach((link) => {
        link.classList.toggle("dim", Boolean(q) && !visibleSections.has(link.getAttribute("href").slice(1)));
    });
};

const cardNodeCache = new WeakMap();

const renderSections = (container, specs, makeCard, updateCard) => {
    let cache = cardNodeCache.get(container);
    if (!cache) {
        cache = { cards: new Map(), sections: new Map() };
        cardNodeCache.set(container, cache);
    }

    const wantedKeys = new Set();
    const wantedSections = new Set();

    specs.forEach((spec, sectionIndex) => {
        wantedSections.add(spec.id);

        let section = cache.sections.get(spec.id);
        if (!section) {
            section = document.createElement("section");
            section.id = spec.id;
            section.className = "belt-section";
            section.innerHTML = `<h3></h3><div class="grid"></div><p class="summary" hidden></p>`;
            cache.sections.set(spec.id, section);
        }
        section.querySelector("h3").textContent = spec.title;

        const expectedSection = container.children[sectionIndex];
        if (expectedSection !== section) {
            container.insertBefore(section, expectedSection || null);
        }

        const grid = section.querySelector(".grid");
        const empty = section.querySelector(".summary");
        empty.dataset.original = spec.empty;
        empty.textContent = spec.empty;

        spec.copies.forEach((copy, index) => {
            const key = spec.id + ":" + copy.serial;
            wantedKeys.add(key);

            let node = cache.cards.get(key);
            if (!node) {
                const tpl = document.createElement("template");
                tpl.innerHTML = makeCard(copy).trim();
                node = tpl.content.firstElementChild;
                cache.cards.set(key, node);
            }
            updateCard(node, copy);

            const current = grid.children[index];
            if (current !== node) {
                grid.insertBefore(node, current || null);
            }
        });

        [...grid.children].slice(spec.copies.length).forEach((node) => {
            const key = spec.id + ":" + node.dataset.serial;
            node.remove();
            if (cache.cards.get(key) === node) {
                cache.cards.delete(key);
            }
        });

        grid.hidden = spec.copies.length === 0;
        empty.hidden = spec.copies.length > 0;
    });

    cache.sections.forEach((section, id) => {
        if (!wantedSections.has(id)) {
            section.remove();
            cache.sections.delete(id);
        }
    });

    cache.cards.forEach((node, key) => {
        if (!wantedKeys.has(key)) {
            node.remove();
            cache.cards.delete(key);
        }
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

const cardTagText = (cardData, kind) => kind === "e"
    ? `Ending · ${TN[cardData.t]} · from ${FN[cardData.f]}`
    : `Opener · ends: ${TN[cardData.en]} · leaves: ${cardData.po === "S" ? "Standing" : "Ground"}`;

const matchesCardQuery = (copy, query) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const view = copyView(copy);
    return (view.n + " " + cardTagText(view, kindOf(copy))).toLowerCase().includes(q);
};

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

    const tag = cardTagText(cardData, kind);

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
            <div class="art"><img class="art-image" src="assets/cards/${cardData.belt}/${cardData.id}.png" alt="" data-fallback="${isEnding ? IC[cardData.t] : "🥋"}">${serial}${badge}</div>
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
