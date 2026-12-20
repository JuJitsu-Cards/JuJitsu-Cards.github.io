const $ = (id) => document.getElementById(id);

const pc = (value) => Math.round(value * 100) + "%";

const rnd = (items) => items[Math.floor(Math.random() * items.length)];

const shuf = (items) => {
  return items
    .map((item) => [Math.random(), item])
    .sort((a, b) => a[0] - b[0])
    .map((entry) => entry[1]);
};

const score = (opener) => {
  const styleBonus = 1 + Math.min(1, opener.s * 2) / 2;
  return opener.e * opener.i * styleBonus;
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
      // Ignore storage read errors and fall back to memory/default.
    }

    return key in mem ? mem[key] : fallback;
  },

  set(key, value) {
    mem[key] = value;

    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      // Ignore storage write errors and keep the in-memory value.
    }
  }
};

const teamIdx = () => {
  return store.get("jc_team", []).filter((index) => O[index]);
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
  const className = `card${isEnding ? " ending" : ""}${options.cls || ""}`;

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
