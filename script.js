import { createAppKit } from "https://esm.sh/@reown/appkit?bundle";
import { EthersAdapter } from "https://esm.sh/@reown/appkit-adapter-ethers?bundle";
import { mainnet, arbitrum, base, polygon } from "https://esm.sh/@reown/appkit/networks?bundle";
import { BrowserProvider } from "https://esm.sh/ethers@6.17.0?bundle";


const REOWN_PROJECT_ID =
"524894897905bb227c95d9bb8f5b6738";


const metadata = {
    name: "Hackathon Agent",
    description: "AI-powered Web3 Hackathon Agent",
    url: "https://daud9.github.io",
    icons: [
        "https://avatars.githubusercontent.com/u/179229932"
    ]
};


const ethersAdapter = new EthersAdapter();


const modal = createAppKit({
    adapters: [ethersAdapter],
    networks: [mainnet, arbitrum, base, polygon],
    projectId: REOWN_PROJECT_ID,
    metadata: metadata,
    features: {
        analytics: true
    }
});


let provider = null;
let signer = null;
let connectedAddress = null;


async function connectWallet() {

    const status =
        document.getElementById("walletStatus");

    const button =
        document.getElementById("connectWallet");


    try {

        status.textContent =
            "🔗 Opening wallet connection...";


        // Open Reown wallet selection
        modal.open({
            view: "Connect",
            namespace: "eip155"
        });


        // Wait for the wallet connection
        const waitForConnection = setInterval(async () => {

            if (modal.getIsConnected()) {

                clearInterval(waitForConnection);

                try {

                    const walletProvider =
                        modal.getWalletProvider();

                    if (!walletProvider) {
                        status.textContent =
                            "❌ Wallet provider not available.";
                        return;
                    }


                    provider =
                        new BrowserProvider(walletProvider);

                    signer =
                        await provider.getSigner();

                    connectedAddress =
                        await signer.getAddress();


                    const shortAddress =
                        connectedAddress.slice(0, 6) +
                        "..." +
                        connectedAddress.slice(-4);


                    status.textContent =
                        "✅ Wallet connected: " +
                        shortAddress;


                    button.textContent =
                        "✅ Wallet Connected";


                    console.log(
                        "Connected wallet:",
                        connectedAddress
                    );

                } catch (error) {

                    console.error(
                        "Provider error:",
                        error
                    );

                    status.textContent =
                        "❌ Could not access wallet.";

                }

            }

        }, 500);


    } catch (error) {

        console.error(
            "Wallet connection error:",
            error
        );

        status.textContent =
            "❌ Wallet connection failed.";

    }
}

let pendingPayment = {
    amount: null,
    token: null,
    recipient: null
};

function sendMessage() {
    const input = document.getElementById("userInput");
    const chat = document.getElementById("chat");

    const message = input.value.trim();

    if (message === "") {
        return;
    }

    // Show user's message
    chat.innerHTML += `
        <div class="message user">
            <strong>👤 You</strong>
            <p>${message}</p>
        </div>
    `;

    input.value = "";

    // Process the message
    setTimeout(() => {
        const response = processMessage(message);

        chat.innerHTML += `
            <div class="message agent">
                <strong>🤖 Agent</strong>
                <p>${response}</p>
            </div>
        `;

        chat.scrollTop = chat.scrollHeight;
    }, 400);
}


function processMessage(message) {

    const text = message.toLowerCase();

    // -------------------------
    // DETECT WALLET ADDRESS
    // -------------------------

    const addressMatch = message.match(
        /0x[a-fA-F0-9]{40}/
    );

    // If a wallet address is provided while
    // a payment is already pending, remember it.
    if (addressMatch && pendingPayment.amount) {

        pendingPayment.recipient = addressMatch[0];

        return buildPaymentResponse();
    }


    // -------------------------
    // PAYMENT DETECTION
    // -------------------------

    if (
        text.includes("send") ||
        text.includes("pay") ||
        text.includes("payment")
    ) {

        // Detect amount
        const amountMatch = message.match(
            /(?:send|pay)\s+(\d+(?:\.\d+)?)\s*(usdc|usdt|eth|matic|sol)?/i
        );

        if (amountMatch) {
            pendingPayment.amount = amountMatch[1];

            if (amountMatch[2]) {
                pendingPayment.token =
                    amountMatch[2].toUpperCase();
            }
        }

        // Detect token
        const tokenMatch = message.match(
            /\b(USDC|USDT|ETH|MATIC|SOL)\b/i
        );

        if (tokenMatch) {
            pendingPayment.token =
                tokenMatch[1].toUpperCase();
        }

        // Detect wallet address
        if (addressMatch) {
            pendingPayment.recipient =
                addressMatch[0];
        }

        return buildPaymentResponse();
    }


    // -------------------------
    // WALLET REQUEST
    // -------------------------

    if (
        text.includes("connect my wallet") ||
        text.includes("connect wallet")
    ) {

        return `
            💰 <strong>Wallet connection requested.</strong>
            <br><br>

            Your wallet will be needed before
            a real Web3 payment can be prepared.

            <br><br>

            🔐 <strong>Next step:</strong>
            Connect a supported Web3 wallet.
        `;
    }


    // -------------------------
    // WEB3 QUESTIONS
    // -------------------------

    if (
        text.includes("web3") ||
        text.includes("blockchain")
    ) {

        return `
            🔗 <strong>Web3 payment workflow</strong>
            <br><br>

            I can help prepare a blockchain payment
            by checking the network, token, amount
            and recipient before requesting confirmation.
        `;
    }


    // -------------------------
    // AI / AGENT
    // -------------------------

    if (
        text.includes("ai") ||
        text.includes("agent")
    ) {

        return `
            🤖 <strong>Agent mode</strong>
            <br><br>

            I can understand your payment request,
            extract transaction details, identify
            missing information and prepare the
            transaction for confirmation.
        `;
    }


    // -------------------------
    // DEFAULT
    // -------------------------

    return `
        💡 I understand your request.

        <br><br>

        Try:

        <br><br>

        <strong>
        "Send 25 USDC to 0x..."
        </strong>
    `;
}

// -------------------------
// PAYMENT WORKFLOW
// -------------------------

function buildPaymentResponse() {

    let response = `
        💳 <strong>Payment request detected.</strong>
        <br><br>
    `;

    response += `
        <strong>Amount:</strong> ${
            pendingPayment.amount || "Not provided"
        }
        <br>
    `;

    response += `
        <strong>Token:</strong> ${
            pendingPayment.token || "Not provided"
        }
        <br>
    `;

    response += `
        <strong>Recipient:</strong> ${
            pendingPayment.recipient || "Not provided"
        }
        <br><br>
    `;


    // Missing amount
    if (!pendingPayment.amount) {

        response += `
            ⚠️ Please provide the payment amount.
        `;

        return response;
    }


    // Missing token
    if (!pendingPayment.token) {

        response += `
            ⚠️ Please provide the token, for example USDC.
        `;

        return response;
    }


    // Missing recipient
    if (!pendingPayment.recipient) {

        response += `
            ⚠️ Please provide the recipient wallet address.
            <br><br>
            🔐 I will require confirmation before any real transaction is executed.
        `;

        return response;
    }


    // Everything is available
    response += `
        ✅ <strong>Payment details complete.</strong>
        <br><br>

        🔍 I have all the information needed to prepare this transaction.
        <br><br>

        🔐 <strong>Confirmation required before execution.</strong>
        <br><br>

        <button onclick="confirmPayment()" class="confirm-btn">
            Confirm Payment
        </button>
    `;

    return response;
}


// -------------------------
// CONFIRM PAYMENT
// -------------------------

function confirmPayment() {

    const chat = document.getElementById("chat");

    chat.innerHTML += `
        <div class="message agent">
            <strong>🤖 Agent</strong>
            <p>
                🔐 <strong>Payment confirmation received.</strong>
                <br><br>
                Transaction is ready for Web3 execution.
                <br><br>
                ⚠️ <strong>Demo mode:</strong> No real transaction has been sent.
            </p>
        </div>
    `;

    chat.scrollTop = chat.scrollHeight;
    }
