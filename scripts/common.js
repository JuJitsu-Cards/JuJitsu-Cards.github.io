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

const providerIcon = (provider) => {
    const icons = {
        email: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="18" width="18" fill="currentColor" aria-hidden="true"><path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2Zm0 4-8 5-8-5V6l8 5 8-5v2Z"/></svg>',
        facebook: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="18" width="18" fill="currentColor" aria-hidden="true"><path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12Z"/></svg>',
        discord: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="18" width="18" fill="currentColor" aria-hidden="true"><path d="M19.54 4.85A19.8 19.8 0 0 0 14.68 3c-.22.4-.46.93-.63 1.34a18.27 18.27 0 0 0-4.1 0A12.5 12.5 0 0 0 9.32 3c-1.7.3-3.34.92-4.86 1.85C1.4 9.44.57 13.91 1 18.32A19.9 19.9 0 0 0 7.07 21c.49-.66.92-1.36 1.29-2.1-.71-.26-1.39-.59-2.03-.97.17-.12.34-.25.5-.39 3.92 1.81 8.17 1.81 12.04 0 .17.14.33.27.5.39-.64.38-1.32.71-2.03.97.37.74.8 1.44 1.29 2.1A19.9 19.9 0 0 0 23 18.32c.5-5.11-.86-9.54-3.46-13.47ZM8.52 15.62c-1.18 0-2.15-1.07-2.15-2.38 0-1.31.95-2.39 2.15-2.39 1.2 0 2.17 1.08 2.15 2.39 0 1.31-.95 2.38-2.15 2.38Zm6.96 0c-1.18 0-2.15-1.07-2.15-2.38 0-1.31.95-2.39 2.15-2.39 1.2 0 2.17 1.08 2.15 2.39 0 1.31-.94 2.38-2.15 2.38Z"/></svg>',
        github: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="18" width="18" fill="currentColor" aria-hidden="true"><path d="M12 2A10 10 0 0 0 8.84 21.5c.5.08.66-.22.66-.48v-1.7c-2.78.61-3.37-1.18-3.37-1.18-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.04 1.53 1.04.9 1.53 2.36 1.09 2.94.83.09-.65.35-1.09.64-1.34-2.22-.25-4.55-1.11-4.55-4.95 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02A9.56 9.56 0 0 1 12 6.8c.85 0 1.7.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.85-2.34 4.7-4.57 4.95.36.31.68.92.68 1.85v2.74c0 .26.16.57.67.48A10 10 0 0 0 12 2Z"/></svg>',
        gitlab: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="90 90 200 200" height="18" width="18" fill="currentColor" aria-hidden="true"><path d="M282.83,170.73l-.27-.69-26.14-68.22a6.81,6.81,0,0,0-2.69-3.24,7,7,0,0,0-8,.43,7,7,0,0,0-2.32,3.52l-17.65,54H154.29l-17.65-54A6.86,6.86,0,0,0,134.32,99a7,7,0,0,0-8-.43,6.87,6.87,0,0,0-2.69,3.24L97.44,170l-.26.69a48.54,48.54,0,0,0,16.1,56.1l.09.07.24.17,39.82,29.82,19.7,14.91,12,9.06a8.07,8.07,0,0,0,9.76,0l12-9.06,19.7-14.91,40.06-30,.1-.08A48.56,48.56,0,0,0,282.83,170.73Z"/></svg>',
        google: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="18" width="18" fill="currentColor" aria-hidden="true"><path d="M21.35 11.1h-9.17v2.98h5.27c-.23 1.5-1.77 4.4-5.27 4.4a6.1 6.1 0 0 1 0-12.2c1.74 0 2.91.74 3.58 1.38l2.44-2.35C16.63 3.83 14.7 3 12.18 3a9.18 9.18 0 1 0 0 18.36c5.3 0 8.82-3.73 8.82-8.98 0-.6-.07-1.06-.15-1.28Z"/></svg>',
        twitch: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" height="18" width="18" fill="currentColor" aria-hidden="true"><path d="M80,32,48,112V416h96v64h64l64-64h80L464,304V32ZM416,288l-64,64H256l-64,64V352H112V80H416Z"/><rect x="320" y="143" width="48" height="129"/><rect x="208" y="143" width="48" height="129"/></svg>',
        x: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="18" width="18" fill="currentColor" aria-hidden="true"><path d="M18.9 2H22l-6.77 7.74L23.2 22h-6.24l-4.89-6.4L6.3 22H3.2l7.24-8.28L2.8 2h6.4l4.42 5.82L18.9 2Zm-1.1 18h1.72L7.77 3.9H5.93L17.8 20Z"/></svg>'
    };

    return icons[provider] || `<span class="provider-letter">${(PROVIDER_NAMES[provider] || provider).charAt(0)}</span>`;
};
