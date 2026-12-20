let G = null;

function playInit() {
  if (teamIdx().length < 5) {
    store.set(
      "jc_msg",
      "Pick your team first: 5 openers, or press Random or Strongest."
    );
    go("team");
    return;
  }

  start();
}

function start() {
  const playerTeam = {
    o: teamIdx().map((index) => O[index]),
    e: [...E]
  };

  const computerTeam = {
    o: shuf(O).slice(0, 5),
    e: [...E]
  };

  const starter = Math.random() < 0.5 ? 0 : 1;

  G = {
    teams: [playerTeam, computerTeam],
    hp: [100, 100],
    st: starter,
    t: 0,
    last: false,
    over: false,
    pick: null,
    res: "",
    log: []
  };

  G.bonus = [0, 1].map((playerIndex) => {
    const belts = new Set(G.teams[playerIndex].o.map((opener) => opener.belt));
    return belts.size === 1;
  });

  const starterText = G.st ? "the computer starts." : "you start.";
  G.log.unshift("Coin flip: " + starterText);

  nxt();
}

function nxt() {
  if (G.over) {
    render();
    return;
  }

  const isStarterTurn = G.t % 2 === 0;
  G.p = isStarterTurn ? G.st : 1 - G.st;

  render();

  if (G.p === 1) {
    setTimeout(ai, 1000);
  }
}

function ai() {
  if (G.over) {
    return;
  }

  const team = G.teams[1];
  const opener = rnd(team.o);
  const compatibleEndings = team.e.filter((ending) => !bad(opener, ending));
  const ending = compatibleEndings.length ? rnd(compatibleEndings) : null;

  mv(1, opener, ending);
}

function mv(playerIndex, opener, ending) {
  const team = G.teams[playerIndex];
  const opponentIndex = 1 - playerIndex;
  const who = playerIndex ? "Computer" : "You";

  team.o = team.o.filter((cardItem) => cardItem !== opener);
  if (ending) {
    team.e = team.e.filter((cardItem) => cardItem !== ending);
  }

  const effectiveness = ending ? (opener.e + ending.e) / 2 : opener.e;

  let style = ending ? Math.max(opener.s, ending.s) : opener.s;
  if (G.bonus[playerIndex]) {
    style = Math.min(1, style * 2);
  }

  const impact = opener.i + (ending ? ending.i : 0);
  const hit = Math.random() < effectiveness;
  const crit = hit && Math.random() < style;
  const damage = hit ? Math.round(impact * 100 * (crit ? 1.5 : 1)) : 0;

  G.hp[opponentIndex] = Math.max(0, G.hp[opponentIndex] - damage);
  G.t += 1;
  G.pick = null;

  const moveName = ending ? `${opener.n} + ${ending.n}` : opener.n;
  const outcome = hit ? (crit ? "flashy finish! " : "") + damage + " damage" : "it fails";
  G.log.unshift(`${who}: ${moveName}: ${outcome}`);

  if (G.last) {
    G.over = true;

    if (G.hp[G.st] <= 0) {
      G.res = "Draw: the last move knocked out the starter.";
    } else if (G.st === 0) {
      G.res = "You win: the computer’s last move was not enough.";
    } else {
      G.res = "The computer wins: your last move was not enough.";
    }
  } else if (G.hp[opponentIndex] === 0) {
    if (opponentIndex === G.st) {
      G.over = true;
      G.res = playerIndex === 0 ? "You win by knockout." : "The computer wins by knockout.";
    } else {
      G.last = true;
      const knockedOut = opponentIndex ? "The computer" : "You";
      G.log.unshift(knockedOut + " got knocked out and get one last move!");
    }
  } else if (G.t >= 10) {
    G.over = true;

    const [playerHp, computerHp] = G.hp;
    if (playerHp === computerHp) {
      G.res = "Draw: equal HP.";
    } else if (playerHp > computerHp) {
      G.res = "You win on HP.";
    } else {
      G.res = "The computer wins on HP.";
    }
  }

  nxt();
}

function pk(index) {
  G.pick = G.teams[0].o[index];
  render();
}

function en(index) {
  mv(0, G.pick, G.teams[0].e[index]);
}

function back() {
  G.pick = null;
  render();
}

function alone() {
  mv(0, G.pick, null);
}

function show(sectionId) {
  const sections = ["waiting", "openerStep", "endingStep", "result"];

  sections.forEach((id) => {
    $(id).hidden = id !== sectionId;
  });
}

function render() {
  [0, 1].forEach((playerIndex) => {
    $("hp" + playerIndex).textContent = G.hp[playerIndex];
    $("bar" + playerIndex).style.width = G.hp[playerIndex] + "%";
    $("st" + playerIndex).textContent = G.st === playerIndex ? " (started)" : "";
  });

  $("turn").textContent = Math.min(G.t + 1, 10);
  $("left").textContent =
    G.teams[1].o.length + " openers and " + G.teams[1].e.length + " endings";

  $("log").innerHTML = G.log
    .map((entry) => `<div>${entry}</div>`)
    .join("");

  if (G.over) {
    $("resText").textContent = G.res;
    show("result");
    return;
  }

  if (G.p === 1) {
    $("waitText").textContent = G.last
      ? "The computer gets one last move…"
      : "The computer is choosing…";
    show("waiting");
    return;
  }

  if (!G.pick) {
    const prompt = (G.last ? "One last move! " : "") + "Your turn: choose an opener";
    $("openerPrompt").textContent = prompt;

    $("handOpeners").innerHTML = G.teams[0].o
      .map((opener, index) => {
        return card(opener, "o", {
          tag: "button",
          attr: `onclick="pk(${index})"`
        });
      })
      .join("");

    show("openerStep");
    return;
  }

  const opener = G.pick;
  const team = G.teams[0];

  $("pickName").textContent = opener.n;

  $("handEndings").innerHTML = team.e
    .map((ending, index) => {
      const reason = bad(opener, ending);
      const attr = `${reason ? "disabled" : ""} onclick="en(${index})"`;

      return card(ending, "e", {
        tag: "button",
        attr: attr,
        note: reason
      });
    })
    .join("");

  $("aloneBtn").disabled = team.e.some((ending) => !bad(opener, ending));
  show("endingStep");
}

if (!window.SPA) {
  playInit();
}
