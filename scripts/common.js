const $ = (id) => document.getElementById(id);

function setPageMsg(id, text) {
    const box = $(id);
    if (!box) return;
    const textEl = box.querySelector(".message-text");
    (textEl || box).textContent = text || "";
    if (text) {
        if (!box.matches(":popover-open")) box.showPopover();
    } else if (box.matches(":popover-open")) {
        box.hidePopover();
    }
}

document.addEventListener("error", (event) => {
    const img = event.target;
    if (img instanceof HTMLImageElement && img.classList.contains("art-image")) {
        img.hidden = true;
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
        el.value = String(dir);
    });
};

const initSortControls = (onChange) => {
    syncSortControls();

    document.querySelectorAll("[data-sort-select], [data-sort-dir]").forEach((el) => {
        el.addEventListener("change", () => {
            setSort(
                document.querySelector("[data-sort-select]").value,
                Number(document.querySelector("[data-sort-dir]").value)
            );
            onChange();
        });
    });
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

const initCardSearch = () => {
    document.querySelectorAll("[data-search-roots]").forEach((input) => {
        input.addEventListener("input", () => {
            applyCardSearch(input.dataset.searchRoots.split(" "), input.value);
        });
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
            section = $("belt-section-template").content.firstElementChild.cloneNode(true);
            section.id = spec.id;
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
                node = makeCard(copy);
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
    const tpl = $("card-template").content.firstElementChild;
    let node = tpl.cloneNode(true);
    if (options.tag && options.tag !== "button") {
        const el = document.createElement(options.tag);
        el.innerHTML = node.innerHTML;
        node = el;
    }

    node.querySelector("h3").textContent = cardData.n;
    node.querySelector(".art-image").src = `assets/cards/${cardData.belt}/${cardData.id}.png`;
    node.querySelector(".tag").textContent = options.tagText || cardTagText(cardData, kind);

    [["EFF", cardData.e], ["STY", cardData.s], ["IMP", cardData.i]].forEach(([label, value]) => {
        const stat = node.querySelector(`.stat[data-stat="${label}"]`);
        stat.querySelector("b").style.setProperty("--v", value);
        stat.querySelector("em").textContent = pc(value);
    });

    const versionClass = cardData.version && cardData.version !== "normal" ? ` version-${cardData.version}` : "";
    const serial = node.querySelector(".serial");
    if (cardData.serial) {
        node.dataset.serial = cardData.serial;
        serial.hidden = false;
        serial.textContent = `#${cardData.serial}${versionClass ? " · " + VERSION_LABEL[cardData.version] : ""}`;
    }
    const badge = node.querySelector(".badge");
    if (options.badge) {
        badge.hidden = false;
        badge.textContent = options.badge;
    }
    const note = node.querySelector(".note");
    if (options.note) {
        note.hidden = false;
        note.textContent = `✗ ${options.note}`;
    }

    node.className = `card ${isEnding ? "ending" : "belt-" + cardData.belt}${versionClass}${options.cls || ""}`;
    if (options.onclick) node.setAttribute("onclick", options.onclick);
    if (options.offset !== undefined) node.style.setProperty("--offset", options.offset);
    return node;
}

const renderCards = (container, copies) => {
    container.replaceChildren(...copies.map((copy) => card(copyView(copy), kindOf(copy), { cls: " reveal" })));
};

// Starting HP of a deck: the HP of the highest belt among its openers
const deckHp = (openers) => {
    const highest = Math.max(...openers.map((opener) => BELTS.indexOf(opener.belt)));
    return BELT_HP[BELTS[highest]];
};
