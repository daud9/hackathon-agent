const REOWN_PROJECT_ID = "524894897905bb227c95d9bb8f5b6738";

let appKit = null;
let provider = null;
let signer = null;
let connectedAddress = null;

const status = document.getElementById("walletStatus");
const button = document.getElementById("connectWallet");

async function initializeWallet() {
    try {
        const { createAppKit, EthersAdapter } =
            await import(
                "https://cdn.jsdelivr.net/npm/@reown/appkit-cdn@1.8.23/dist/appkit.min.js"
            );

        const ethersAdapter = new EthersAdapter();

        const metadata = {
            name: "Hackathon Agent",
            description: "AI-powered Web3 Hackathon Agent",
            url: "https://daud9.github.io",
            icons: [
                "https://daud9.github.io/hackathon-agent/icon.png"
            ]
        };

        appKit = createAppKit({
            adapters: [ethersAdapter],
            networks: [
                "eip155:1",
                "eip155:42161",
                "eip155:8453",
                "eip155:137"
            ],
            metadata,
            projectId: REOWN_PROJECT_ID,
            features: {
                analytics: true
            }
        });

        console.log("Reown AppKit initialized");

    } catch (error) {
        console.error("AppKit initialization error:", error);

        if (status) {
            status.textContent =
                "❌ Wallet system failed to initialize.";
        }
    }
}

async function connectWallet() {
    if (!appKit) {
        status.textContent = "⏳ Opening wallet connection...";
        await initializeWallet();
    }

    try {
        status.textContent = "⏳ Opening wallet selector...";

        await appKit.open();

        console.log("Wallet selector opened");

    } catch (error) {
        console.error("Wallet connection error:", error);

        status.textContent =
            "❌ Wallet connection failed.";

        button.textContent = "🔗 Connect Wallet";
    }
}

if (button) {
    button.addEventListener("click", connectWallet);
}

initializeWallet();
