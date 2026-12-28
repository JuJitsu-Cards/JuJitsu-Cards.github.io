// Login page: log in, or create an account and confirm the email with the code we send.

function loginMessage(text) {
    $("loginMsg").textContent = text;
}

function loginDetails() {
    return { email: $("email").value.trim(), password: $("password").value };
}

// Shows the box where you type the code from your email
function showCodeBox(email) {
    $("codeEmail").textContent = email;
    $("codeBox").hidden = false;
    $("code").focus();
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
    loginMessage("Account created. We sent a code to your email. If no code arrives, this email may already have an account: try Log in.");
}

async function confirmCode() {
    const email = loginDetails().email;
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
    const { error } = await sb.auth.resend({ type: "signup", email: loginDetails().email });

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

// Only show the providers that are turned on in server.js
document.querySelectorAll("#providers .provider").forEach((button) => {
    button.hidden = !ENABLED_PROVIDERS.includes(button.dataset.provider);
});
$("providers").hidden = ENABLED_PROVIDERS.length === 0;
