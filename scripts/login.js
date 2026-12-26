// Login page: log in, or create an account, with the server.

function loginMessage(text) {
    $("loginMsg").textContent = text;
}

function loginDetails() {
    return { email: $("email").value.trim(), password: $("password").value };
}

async function logIn() {
    const { error } = await sb.auth.signInWithPassword(loginDetails());

    if (error) {
        loginMessage(error.message);
        return;
    }

    window.location.href = "index.html";
}

async function signUp() {
    const { data, error } = await sb.auth.signUp(loginDetails());

    if (error) {
        loginMessage(error.message);
        return;
    }

    if (data.session) {
        window.location.href = "index.html";
    } else {
        loginMessage("Account created. Check your email to confirm it, then log in.");
    }
}

// Already logged in: go to the menu. Enter in the password box logs in.
sb.auth.getSession().then(({ data }) => {
    if (data.session) {
        window.location.href = "index.html";
    }
});

$("password").addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        logIn();
    }
});
