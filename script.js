const REOWN_PROJECT_ID = "52489497905bb227c95d9bb8f5b6738";

let connectedAddress = null;

const status = document.getElementById("walletStatus");
const button = document.getElementById("connectWallet");


// ===============================
// CONNECT WALLET
// ===============================

async function connectWallet() {
    try {
        status.textContent = "🔄 Detecting wallet...";
        button.disabled = true;

        if (!window.ethereum) {
            status.textContent =
                "❌ No wallet detected. Open this site inside a Web3 wallet browser.";
            button.disabled = false;
            return;
        }

        status.textContent = "🔄 Requesting wallet connection...";

        const accounts = await window.ethereum.request({
            method: "eth_requestAccounts"
        });

        if (!accounts || accounts.length === 0) {
            throw new Error("No wallet account was returned.");
        }

        connectedAddress = accounts[0];

        await updateWalletInfo();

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


// ===============================
// UPDATE WALLET INFORMATION
// ===============================

async function updateWalletInfo() {

    if (!window.ethereum || !connectedAddress) {
        return;
    }

    try {

        // Get current network
        const chainId = await window.ethereum.request({
            method: "eth_chainId"
        });

        // Get wallet balance
        const balanceHex = await window.ethereum.request({
            method: "eth_getBalance",
            params: [connectedAddress, "latest"]
        });

        const balanceWei = BigInt(balanceHex);

        const balanceEth =
            Number(balanceWei) / 1e18;

        const shortAddress =
            connectedAddress.slice(0, 6) +
            "..." +
            connectedAddress.slice(-4);

        const networkName =
            getNetworkName(chainId);

        status.innerHTML = `
            ✅ Wallet connected: ${shortAddress}
            <br>
            🌐 Network: ${networkName}
            <br>
            💰 Balance: ${balanceEth.toFixed(4)} ETH
        `;

        button.textContent = "✅ Wallet Connected";

        console.log("Wallet:", connectedAddress);
        console.log("Chain ID:", chainId);
        console.log("Network:", networkName);
        console.log("Balance:", balanceEth);

    } catch (error) {

        console.error(
            "Failed to read wallet information:",
            error
        );

        status.textContent =
            "⚠️ Wallet connected, but wallet information could not be read.";
    }
}


// ===============================
// NETWORK NAME
// ===============================

function getNetworkName(chainId) {

    const networks = {

        "0x1": "Ethereum Mainnet",

        "0xaa36a7": "Sepolia Testnet",

        "0x89": "Polygon",

        "0x13882": "Polygon Amoy",

        "0xa": "Optimism",

        "0xa4b1": "Arbitrum One",

        "0x2105": "Base",

        "0x14a34": "Base Sepolia",

        "0x38": "BNB Smart Chain",

        "0x61": "BNB Testnet",

        "0x2329": "Ritual Testnet"
    };

    return networks[chainId] || "Unknown EVM Network";
}


// ===============================
// ACCOUNT CHANGES
// ===============================

if (window.ethereum) {

    window.ethereum.on(
        "accountsChanged",
        async function(accounts) {

            if (accounts.length === 0) {

                connectedAddress = null;

                status.textContent =
                    "Wallet disconnected.";

                button.textContent =
                    "🔗 Connect Wallet";

                return;
            }

            connectedAddress = accounts[0];

            await updateWalletInfo();
        }
    );


    // ===============================
    // NETWORK CHANGES
    // ===============================

    window.ethereum.on(
        "chainChanged",
        async function() {

            console.log("Network changed");

            if (connectedAddress) {
                await updateWalletInfo();
            }
        }
    );
}


// ===============================
// CHAT
// ===============================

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


// ===============================
// SECURITY: ESCAPE HTML
// ===============================

function escapeHtml(text) {

    const div = document.createElement("div");

    div.textContent = text;

    return div.innerHTML;
}


// ===============================
// CONNECT BUTTON
// ===============================

if (button) {

    button.addEventListener(
        "click",
        connectWallet
    );
}


// ===============================
// INITIAL STATE
// ===============================

status.textContent =
    "Wallet not connected";

console.log(
    "🤖 Hackathon Agent loaded."
);
