
const https = require("https");

const resourcePrices = {
  "Lesson Notes": 5,
  "Lesson Plans": 5,
  "Schemes of Work": 10,
  "Past Questions": 10,
  "College of Education": 15,
  "Complete Packages": 20
};

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({
      message: "Method not allowed"
    });
  }

  try {
    const body = typeof req.body === "string"
      ? JSON.parse(req.body)
      : req.body;

    const { name, email, phone, resource } = body || {};
    const amount = resourcePrices[resource];

    if (!name || !email || !phone || !amount) {
      return res.status(400).json({
        message: "Please provide valid order details."
      });
    }

    const secretKey = process.env.PAYSTACK_SECRET_KEY;

    if (!secretKey) {
      return res.status(500).json({
        message: "Payment service is not configured."
      });
    }

    const payload = JSON.stringify({
      email,
      amount: amount * 100,
      currency: "GHS",
      metadata: {
        customer_name: name,
        phone,
        resource
      }
    });

    const options = {
      hostname: "api.paystack.co",
      path: "/transaction/initialize",
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(payload)
      }
    };

    const payment = await new Promise((resolve, reject) => {
      const request = https.request(options, response => {
        let data = "";

        response.on("data", chunk => {
          data += chunk;
        });

        response.on("end", () => {
          try {
            resolve(JSON.parse(data));
          } catch {
            reject(new Error("Invalid payment response."));
          }
        });
      });

      request.on("error", reject);
      request.write(payload);
      request.end();
    });

    if (!payment.status || !payment.data?.authorization_url) {
      return res.status(400).json({
        message: payment.message || "Payment initialization failed."
      });
    }

    return res.status(200).json({
      authorization_url: payment.data.authorization_url,
      reference: payment.data.reference
    });

  } catch (error) {
    console.error("Payment initialization error:", error);

    return res.status(500).json({
      message: "Unable to initialize payment. Please try again."
    });
  }
};
