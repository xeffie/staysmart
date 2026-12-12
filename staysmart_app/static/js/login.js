/* =========================
   01 · DOM elements
========================= */

const loginForm = document.getElementById("login-form");
const loginError = document.getElementById("login-error");
const loginButton = loginForm.querySelector("button");


/* =========================
   02 · Authentication
========================= */

async function handleLogin(event) {
    event.preventDefault();

    loginError.textContent = "";
    setLoading(true);

    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;

    try {
        const response = await fetch("/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (!response.ok) {
            loginError.textContent = data.error || "Unable to sign in";
            return;
        }

        sessionStorage.setItem("access_token", data.access_token);
        window.location.href = "/dashboard";

    } catch (error) {
        loginError.textContent =
            "Unable to connect to the server. Please try again.";

    } finally {
        setLoading(false);
    }
}


/* =========================
   03 · UI state
========================= */

function setLoading(isLoading) {
    loginButton.disabled = isLoading;
    loginButton.textContent = isLoading
        ? "Signing in..."
        : "Sign in →";
}


/* =========================
   04 · Initialization
========================= */

loginForm.addEventListener("submit", handleLogin);