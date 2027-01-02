const apiKeyInput = document.getElementById("apiKey");
const statusBox = document.getElementById("status");

async function loadSettings() {

    const settings = await chrome.storage.local.get(
        "apiKey"
    );

    if (settings.apiKey) {
        statusBox.textContent = "API key configured.";
    }
}

document.getElementById("save")
    .addEventListener("click", async () => {

        const apiKey = apiKeyInput.value.trim();

        if (!/^[a-f0-9]{64}$/.test(apiKey)) {
            statusBox.textContent =
                "Enter a valid 64-character API key.";
            return;
        }

        await chrome.storage.local.set({
            apiKey: apiKey
        });

        apiKeyInput.value = "";

        statusBox.textContent =
            "Configuration saved successfully.";
    });


document.getElementById("test")
    .addEventListener("click", async () => {

        statusBox.textContent = "Connecting...";

        try {

            const response = await fetch(
                "http://127.0.0.1:8000/health"
            );

            if (!response.ok) {
                throw new Error("Backend unavailable");
            }

            const data = await response.json();

            statusBox.textContent =
                data.status === "healthy"
                ? "Backend connected successfully."
                : "Unexpected backend response.";

        } catch (error) {

            statusBox.textContent =
                "Connection failed. Start FastAPI.";

        }
    });

loadSettings();