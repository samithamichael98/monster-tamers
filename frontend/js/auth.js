const API_BASE_URL = "https://localhost:8000";

const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");
const authMessage = document.getElementById("auth-message");

// LOGIN
if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const username = document.getElementById("username").value.trim();
        const password = document.getElementById("password").value;
        const button = document.getElementById("login-button");

        authMessage.textContent = "";
        button.disabled = true;
        button.textContent = "Logging in...";

        try {
            const response = await fetch(`${API_BASE_URL}/api/users/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ username, password }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || "Login failed");
            }

            localStorage.setItem("access_token", data.access_token);

            // Verify the token and load profile
                const profileResponse = await fetch(`${API_BASE_URL}/api/users/me`, {
                    headers: {
                        "Authorization": `Bearer ${data.access_token}`,
                    },
                });

                if (!profileResponse.ok) {
                    throw new Error("Login succeeded, but profile loading failed.");
                }

                const profile = await profileResponse.json();

// Save logged-in player's information
localStorage.setItem("user_id", profile.id);
localStorage.setItem("username", profile.username);
localStorage.setItem("user_email", profile.email);

            window.location.href = "index.html";

        } catch (error) {
            authMessage.textContent = error.message;
        } finally {
            button.disabled = false;
            button.textContent = "Login";
        }
    });
}

// REGISTER
if (registerForm) {
    registerForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const username = document.getElementById("username").value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const button = document.getElementById("register-button");

        authMessage.textContent = "";
        button.disabled = true;
        button.textContent = "Creating account...";

        try {
            const response = await fetch(`${API_BASE_URL}/api/users/register`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ username, email, password }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || "Registration failed");
            }

            authMessage.style.color = "#4ade80";
            authMessage.textContent = "Account created successfully! Redirecting to login...";

            setTimeout(() => {
                window.location.href = "login.html";
            }, 1500);

        } catch (error) {
            authMessage.style.color = "#f87171";
            authMessage.textContent = error.message;
        } finally {
            button.disabled = false;
            button.textContent = "Register";
        }
    });
}