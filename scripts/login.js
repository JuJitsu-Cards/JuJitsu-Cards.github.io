// Login page: log in, or create an account and confirm the email with the code we send.

function loginMessage(text) {
    setPageMsg("loginMsg", text);
}

let pendingCodeEmail = "";

function loginDetails() {
    return { email: $("email").value.trim(), password: $("password").value };
}

// Swaps the login form for the code form
function showCodeBox(email) {
    pendingCodeEmail = email;
    $("codeEmail").textContent = email;
    $("authForm").hidden = true;
    $("codeBox").hidden = false;
    $("code").focus();
}

function showEmailForm() {
    $("codeBox").hidden = true;
    $("authForm").hidden = false;
    $("email").focus();
}

async function logIn() {
    const { error } = await sb.auth.signInWithPassword(loginDetails());

    if (error) {
        if (/not confirmed/i.test(error.message)) {
            // The account exists but the email was never confirmed: send a new code
            const { email } = loginDetails();
            await sb.auth.resend({ type: "signup", email });
            showCodeBox(email);
            loginMessage("This email is not confirmed yet. We sent you a new code.");
        } else {
            loginMessage(error.message);
        }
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
        // The server does not ask for a confirmation: you are in
        window.location.href = "index.html";
        return;
    }

    showCodeBox(loginDetails().email);
    loginMessage("The account is now pending confirmation. We sent a code to your email. If no code arrives, check the spam folder or try logging in.");
}

async function confirmCode() {
    const email = loginDetails().email || pendingCodeEmail;
    const token = $("code").value.trim();

    // The code of a new account is a "signup" code. Some projects send it as an "email" code.
    let result = await sb.auth.verifyOtp({ email, token, type: "signup" });

    if (result.error) {
        result = await sb.auth.verifyOtp({ email, token, type: "email" });
    }

    if (result.error) {
        loginMessage("That code did not work: " + result.error.message);
        return;
    }

    window.location.href = "index.html";
}

async function resendCode() {
    const { error } = await sb.auth.resend({ type: "signup", email: loginDetails().email || pendingCodeEmail });

    loginMessage(error ? error.message : "We sent you a new code.");
}

// Already logged in: go to the menu. Enter logs in (or confirms the code).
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

$("code").addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        confirmCode();
    }
});

// Log in (or sign up) with another account, like Discord or Google
async function loginWith(provider) {
    const { error } = await sb.auth.signInWithOAuth({
        provider,
        options: { redirectTo: new URL("login.html", window.location.href).href }
    });

    if (error) {
        loginMessage(error.message);
    }
}

// Only show the providers that are turned on in server.js, with their icon
document.querySelectorAll("#providers .provider").forEach((button) => {
    const provider = button.dataset.provider;
    button.hidden = !ENABLED_PROVIDERS.includes(provider);
    const icon = providerIcon(provider);
    if (icon.startsWith("<svg")) {
        button.insertAdjacentHTML("afterbegin", icon);
    }
});
$("providers").hidden = ENABLED_PROVIDERS.length === 0;
