const REOWN_PROJECT_ID = "524894897905bb227c95d9bb8f5b6738";

let provider = null;
let signer = null;
let connectedAddress = null;

const status = document.getElementById("walletStatus");
const button = document.getElementById("connectWallet");

async function connectWallet() {
    try {
        status.textContent = "🔄 Detecting wallet...";
        button.disabled = true;

        // Check for an injected EVM wallet
        if (!window.ethereum) {
            status.textContent =
                "❌ No wallet provider detected. Open this site inside MetaMask, Rabby, TokenPocket, or another EVM wallet browser.";
            button.disabled = false;
            return;
        }

        status.textContent = "🔄 Requesting wallet connection...";

        // Request accounts directly from the wallet
        const accounts = await window.ethereum.request({
            method: "eth_requestAccounts"
        });

        if (!accounts || accounts.length === 0) {
            throw new Error("No wallet account was returned.");
        }

        connectedAddress = accounts[0];

        const shortAddress =
            connectedAddress.slice(0, 6) +
            "..." +
            connectedAddress.slice(-4);

        status.textContent = "✅ Wallet connected: " + shortAddress;
        button.textContent = "✅ Wallet Connected";

        console.log("Connected wallet:", connectedAddress);

        button.disabled = false;

    } catch (error) {
        console.error("Wallet connection error:", error);

        if (error.code === 4001) {
            status.textContent = "❌ Connection rejected by user.";
        } else {
            status.textContent =
                "❌ Wallet error: " +
                (error.message || "Unknown error");
        }

        button.disabled = false;
    }
}


// Listen for account changes
if (window.ethereum) {

    window.ethereum.on("accountsChanged", function(accounts) {

        if (accounts.length === 0) {

            connectedAddress = null;

            status.textContent =
                "Wallet disconnected.";

            button.textContent =
                "🔗 Connect Wallet";

        } else {

            connectedAddress = accounts[0];

            const shortAddress =
                connectedAddress.slice(0, 6) +
                "..." +
                connectedAddress.slice(-4);

            status.textContent =
                "✅ Wallet connected: " + shortAddress;

            button.textContent =
                "✅ Wallet Connected";
        }
    });


    // Listen for network changes
    window.ethereum.on("chainChanged", function() {

        console.log("Network changed");

        status.textContent =
            "🔄 Network changed. Wallet connected.";
    });
}


// Chat function
function sendMessage() {

    const input =
        document.getElementById("userInput");

    const chat =
        document.getElementById("chat");

    const message =
        input.value.trim();

    if (message === "") {
        return;
    }

    chat.innerHTML += `
        <div class="message user">
            <strong>👤 You</strong>
            <p>${escapeHtml(message)}</p>
        </div>
    `;

    input.value = "";

    chat.innerHTML += `
        <div class="message agent">
            <strong>🤖 Agent</strong>
            <p>
                I'm processing your request.
                Hackathon Agent functionality is currently
                running in demo mode.
            </p>
        </div>
    `;

    chat.scrollTop = chat.scrollHeight;
}


// Basic HTML escaping
function escapeHtml(text) {

    const div = document.createElement("div");

    div.textContent = text;

    return div.innerHTML;
}


// Connect button
if (button) {
    button.addEventListener("click", connectWallet);
}


// Initial state
console.log("Hackathon Agent loaded.");

status.textContent =
    "Wallet not connected";
