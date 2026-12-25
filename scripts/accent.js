try {
    const save = JSON.parse(localStorage.getItem("jc_save") || "null");
    if (save && save.belt) {
        document.documentElement.dataset.belt = save.belt;
    }
} catch (error) {
}
