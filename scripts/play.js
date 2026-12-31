let G = null;

const PLAYER_NAMES = ["You", "Computer"];

function playInit() {
    const save = getSave();

    if (deckCopies(save, "deck").length < 5) {
        store.set("jc_msg", "Pick your deck first: 5 openers (and your endings), or press Random or Strongest.");
        location.href = "deck.html";
        return;
    }

    start();
}

function start() {
    const save = getSave();

    // Your cards, with their numbers and versions
    const playerDeck = {
        o: deckCopies(save, "deck").map(copyView),
        e: deckCopies(save, "endingDeck").map(copyView)
    };

    // The computer picks a random belt that you have unlocked and 5 openers from it
    // (so it gets Style x2 too), plus up to 5 random endings from those belts
    const allowedBelts = unlockedBelts(save);
    const computerBelt = rnd(allowedBelts);
    const computerDeck = {
        o: shuf(O.filter((opener) => opener.belt === computerBelt)).slice(0, 5),
        e: shuf(E.filter((ending) => allowedBelts.includes(ending.belt))).slice(0, 5)
    };

    const startingHp = [deckHp(playerDeck.o), deckHp(computerDeck.o)];

    const starter = Math.random() < 0.5 ? 0 : 1;

    G = {
        decks: [playerDeck, computerDeck],
        hp: [...startingHp],
        maxHp: [...startingHp],
        st: starter,
        t: 0,
        last: false,
        over: false,
        pick: null,
        res: "",
        lastMove: null,
        coinText: "Coin flip: " + (starter ? "the computer starts." : "you start."),
        log: []
    };

    // A deck made of one belt gets Style x2
    G.bonus = [0, 1].map((playerIndex) => {
        const belts = new Set(G.decks[playerIndex].o.map((opener) => opener.belt));
        return belts.size === 1;
    });

    G.log.unshift(G.coinText);
    $("damage0").textContent = "";
    $("damage1").textContent = "";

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

// The computer's expected damage for one move (it uses the same rules as mv)
function expectedDamage(opener, ending, hasBonus) {
    const effectiveness = ending ? (opener.e + ending.e) / 2 : opener.e;
    let style = ending ? Math.max(opener.s, ending.s) : opener.s;
    if (hasBonus) {
        style = Math.min(1, style * 2);
    }

    const impact = (opener.i + (ending ? ending.i : 0)) * 100;
    return effectiveness * impact * (1 + style / 2);
}

// Level 1: look at every move the computer is allowed to make and play the one
// that does the most damage on average. A bit of randomness (+/- 15%) keeps it from
// always playing in the same order.
function ai() {
    if (G.over) {
        return;
    }

    const deck = G.decks[1];
    const options = [];

    deck.o.forEach((opener) => {
        const fittingEndings = deck.e.filter((ending) => !bad(opener, ending));

        // An opener can only be played alone when no ending fits it
        if (fittingEndings.length === 0) {
            options.push({ opener, ending: null });
        }

        fittingEndings.forEach((ending) => options.push({ opener, ending }));
    });

    const rated = options.map((option) => {
        const noise = 0.85 + Math.random() * 0.3;
        return { ...option, value: expectedDamage(option.opener, option.ending, G.bonus[1]) * noise };
    });

    const best = rated.reduce((top, option) => (option.value > top.value ? option : top));

    mv(1, best.opener, best.ending);
}

function mv(playerIndex, opener, ending) {
    const deck = G.decks[playerIndex];
    const opponentIndex = 1 - playerIndex;
    const who = PLAYER_NAMES[playerIndex];

    deck.o = deck.o.filter((cardItem) => cardItem !== opener);
    if (ending) {
        deck.e = deck.e.filter((cardItem) => cardItem !== ending);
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

    // What the middle of the table shows until the next move
    G.lastMove = { opener, ending, text: `${who}: ${outcome}` };
    popDamage(opponentIndex, hit ? "-" + damage : "miss");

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
    G.pick = G.decks[0].o[index];
    render();
}

function en(index) {
    mv(0, G.pick, G.decks[0].e[index]);
}

function back() {
    G.pick = null;
    render();
}

function alone() {
    mv(0, G.pick, null);
}

// ---------- Drawing the screen ----------

// "opener" = you choose an opener, "ending" = you choose an ending,
// "waiting" = the computer is choosing, "over" = the fight is finished
function currentStep() {
    if (G.over) {
        return "over";
    }

    if (G.p === 1) {
        return "waiting";
    }

    return G.pick ? "ending" : "opener";
}

// Position of a card in a fan: -2 ... +2 around the middle card
const fanOffset = (index, count) => index - (count - 1) / 2;

// Restarts the little "-24" animation next to a health bar
function popDamage(playerIndex, text) {
    const element = $("damage" + playerIndex);
    element.textContent = text;
    element.classList.remove("show");
    void element.offsetWidth;
    element.classList.add("show");
}

function renderPhase(step) {
    // Only shows whose turn it is
    const titles = {
        over: "Fight over",
        waiting: G.last ? "Opponent's last move" : "Opponent's turn",
        opener: G.last ? "Your last move" : "Your turn",
        ending: G.last ? "Your last move" : "Your turn"
    };

    $("phaseTitle").textContent = titles[step];
}

function renderPlayers() {
    [0, 1].forEach((playerIndex) => {
        const endingsLeft = G.decks[playerIndex].e.length;
        const started = G.st === playerIndex ? " · started" : "";

        $("hp" + playerIndex).textContent = G.hp[playerIndex];
        $("bar" + playerIndex).style.width = (G.hp[playerIndex] / G.maxHp[playerIndex]) * 100 + "%";
        $("bonus" + playerIndex).textContent = G.bonus[playerIndex] ? "Style ×2" : "";
        $("info" + playerIndex).textContent = endingsLeft + " endings left" + started;
    });
}

function renderOpponentHand() {
    const count = G.decks[1].o.length;
    const tpl = $("card-back-template").content;

    $("opponentHand").replaceChildren(...Array.from({ length: count }, (_, index) => {
        const node = tpl.firstElementChild.cloneNode(true);
        node.style.setProperty("--offset", fanOffset(index, count));
        return node;
    }));
}

function renderPlayerHand(step) {
    const hand = $("playerHand");
    const deck = G.decks[0];

    if (step === "over") {
        hand.replaceChildren();
        return;
    }

    if (step === "ending") {
        hand.replaceChildren(...deck.e.map((ending, index) => {
            const reason = bad(G.pick, ending);
            const node = card(ending, "e", {
                onclick: reason ? "" : `en(${index})`,
                note: reason,
                offset: fanOffset(index, deck.e.length)
            });
            node.disabled = Boolean(reason);
            return node;
        }));
        return;
    }

    // Your openers. You can only click them on your own turn
    const clickable = step === "opener";

    hand.replaceChildren(...deck.o.map((opener, index) => card(opener, "o", {
        tag: clickable ? "button" : "div",
        onclick: clickable ? `pk(${index})` : "",
        offset: fanOffset(index, deck.o.length)
    })));
}

function renderTable(step) {
    const table = $("tableCards");
    let text = "";

    if (step === "ending") {
        const slot = document.createElement("div");
        slot.className = "ending-slot";
        slot.textContent = "Ending";
        table.replaceChildren(card(G.pick, "o"), slot);
        text = "Choose an ending below, or play the opener alone";
        $("aloneBtn").disabled = G.decks[0].e.some((ending) => !bad(G.pick, ending));
    } else if (G.lastMove) {
        const nodes = [card(G.lastMove.opener, "o")];
        if (G.lastMove.ending) nodes.push(card(G.lastMove.ending, "e"));
        table.replaceChildren(...nodes);
        text = G.lastMove.text;
    } else {
        table.replaceChildren();
        text = G.coinText;
    }

    $("tableText").textContent = text;
}

function renderLog() {
    const log = $("log");

    // G.log has the newest entry first, a chat shows the newest at the bottom
    log.replaceChildren(...[...G.log].reverse().map((entry) => {
        const div = document.createElement("div");
        div.textContent = entry;
        return div;
    }));
    log.scrollTop = log.scrollHeight;
}

function render() {
    const step = currentStep();

    renderPhase(step);
    renderPlayers();
    renderOpponentHand();
    renderPlayerHand(step);
    renderTable(step);
    renderLog();

    const result = $("result");
    $("resText").textContent = G.res;
    if (step === "over") {
        if (!result.open) result.showModal();
    } else if (result.open) {
        result.close();
    }
}

startPage(playInit);