function teamInit() {
  const scrollY = window.scrollY;
  const selected = teamIdx();

  $("teamMsg").textContent = store.get("jc_msg", "");
  store.set("jc_msg", "");

  $("teamCount").textContent = selected.length;

  $("teamOpeners").innerHTML = O.map((opener, index) => {
    const isSelected = selected.includes(index);
    return card(opener, "o", {
      tag: "button",
      cls: isSelected ? " selected" : "",
      attr: `onclick="pick(${index})"`
    });
  }).join("");

  $("teamEndings").innerHTML = E.map((ending) => {
    return card(ending, "e");
  }).join("");

  window.scrollTo(0, scrollY);
}

function pick(index) {
  let selected = teamIdx();

  if (selected.includes(index)) {
    selected = selected.filter((item) => item !== index);
  } else if (selected.length < 5) {
    selected.push(index);
  } else {
    store.set(
      "jc_msg",
      "Your team already has 5 openers. Tap a picked card to remove it first."
    );
  }

  store.set("jc_team", selected);
  teamInit();
}

function rand() {
  const allIndexes = [...O.keys()];
  const randomTeam = shuf(allIndexes).slice(0, 5);
  store.set("jc_team", randomTeam);
  teamInit();
}

function strong() {
  const strongestTeam = [...O.keys()]
    .sort((a, b) => score(O[b]) - score(O[a]))
    .slice(0, 5);

  store.set("jc_team", strongestTeam);
  teamInit();
}

if (!window.SPA) {
  teamInit();
}
