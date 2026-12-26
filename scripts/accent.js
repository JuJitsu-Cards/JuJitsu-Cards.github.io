// Colours the page by your belt right away. The belt is remembered here by server.js.
try {
    const belt = localStorage.getItem("jc_belt");
    if (belt) {
        document.documentElement.dataset.belt = belt;
    }
} catch (error) {
}
