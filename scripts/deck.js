function deckInit() {
	const scrollY = window.scrollY;
	const selected = deckIdx();

	$("deckMsg").textContent = store.get("jc_msg", "");
  	store.set("jc_msg", "");

  	$("deckCount").textContent = selected.length;

  	$("deckOpeners").innerHTML = O.map((opener, index) => {
    	const isSelected = selected.includes(index);
    	return card(opener, "o", {
			tag: "button",
			cls: isSelected ? " selected" : "",
			attr: `onclick="pick(${index})"`
		});
  	}).join("");

  	$("deckEndings").innerHTML = E.map((ending) => {
    	return card(ending, "e");
  	}).join("");

  	window.scrollTo(0, scrollY);
}

function pick(index) {
  	let selected = deckIdx();

  	if (selected.includes(index)) {
    	selected = selected.filter((item) => item !== index);
  	} else if (selected.length < 5) {
    	selected.push(index);
  	} else {
    	store.set(
      		"jc_msg",
      		"Your deck already has 5 openers. Tap a picked card to remove it first."
    	);
  	}

  	store.set("jc_deck", selected);
  	deckInit();
}

function rand() {
  	const allIndexes = [...O.keys()];
  	const randomDeck = shuf(allIndexes).slice(0, 5);
  	store.set("jc_deck", randomDeck);
  	deckInit();
}

function strong() {
  	const strongestDeck = [...O.keys()]
    	.sort((a, b) => score(O[b]) - score(O[a]))
    	.slice(0, 5);

  	store.set("jc_deck", strongestDeck);
  	deckInit();
}

if (!window.SPA) {
  	deckInit();
}