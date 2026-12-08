
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      message: "Method not allowed"
    });
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY;

  if (!secretKey) {
    return res.status(500).json({
      message: "Payment configuration missing"
    });
  }

  try {
    const { email, amount } = req.body;

    if (!email || !amount || Number(amount) <= 0) {
      return res.status(400).json({
        message: "Valid email and amount are required"
      });
    }

    const reference =
      "STG-" + Date.now() + "-" +
      Math.random().toString(36).slice(2, 8);

    const response = await fetch(
      "https://api.paystack.co/transaction/initialize",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email,
          amount: Math.round(Number(amount) * 100),
          reference,
          callback_url:
            process.env.PAYSTACK_CALLBACK_URL
        })
      }
    );

    const data = await response.json();

    if (!response.ok || !data.status) {
      return res.status(400).json({
        message: data.message || "Payment initialization failed"
      });
    }

    return res.status(200).json({
      authorization_url: data.data.authorization_url,
      reference: data.data.reference
    });

  } catch (error) {
    return res.status(500).json({
      message: "Unable to initialize payment"
    });
  }
}
