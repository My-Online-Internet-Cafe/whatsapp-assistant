// api/webhook.js
// Step 1: prove the round trip. A customer message comes in, "pong" goes back. No AI yet.

const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN;
const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN;
const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
const GRAPH = "https://graph.facebook.com/v25.0";

export default async function handler(req, res) {
  // Meta calls this once when you save the webhook
  if (req.method === "GET") {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];
    if (mode === "subscribe" && token === VERIFY_TOKEN) {
      return res.status(200).send(challenge);
    }
    return res.status(403).send("Verification failed");
  }

  if (req.method !== "POST") return res.status(405).send("Method not allowed");

  try {
    const value = req.body?.entry?.[0]?.changes?.[0]?.value;
    const message = value?.messages?.[0];

    // Delivery/read receipts arrive here too. Ignore them.
    if (!message) {
      console.log("non-message event (status update)");
      return res.status(200).send("ok");
    }

    console.log("incoming", message.from, message.type, message.text?.body);

    const result = await sendText(message.from, "pong");
    // This line is the whole point: it shows WhatsApp's answer to our send.
    console.log("send result", result.status, JSON.stringify(result.body));
  } catch (err) {
    console.error("webhook error", err);
  }

  // Always 200, so Meta doesn't keep retrying or disable the webhook.
  return res.status(200).send("ok");
}

async function sendText(to, body) {
  const r = await fetch(`${GRAPH}/${PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${ACCESS_TOKEN}`,
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "text",
      text: { body },
    }),
  });
  const data = await r.json().catch(() => ({}));
  return { status: r.status, body: data };
}
