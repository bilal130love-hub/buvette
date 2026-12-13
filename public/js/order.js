const axios = require('axios');
const Order = require("./ordershema");

const MAD_TO_USD_RATE = 0.10; // 1 MAD = 0.10 USD

// Helper: Get OAuth Token from PayPal
async function paypaltoken() {
  const baseURL = process.env.PAYPAL_BASE_URL.replace(/\/$/, '');
  
  const res = await axios({
    url: `${baseURL}/v1/oauth2/token`,
    method: 'post',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    data: 'grant_type=client_credentials',
    auth: {
      username: process.env.PAYPAL_CLIENT_ID,
      password: process.env.PAYPAL_SECRET,
    },
  });

  return res.data.access_token;
}

// 1. Helper: Fetch order items from DB via Cookie
async function findOrder(req) {
  const userId = req.userId;
  
  if (!userId) {
    throw new Error("Missing userId on request.");
  }

  const userOrders = await Order.find({ userid: userId });
  return userOrders;
}

// 2. Helper: Map DB orders into PayPal's item schema
async function mapOrder(req) {
  const orders = await findOrder(req);

  const mappedItems = orders.map((order) => ({
    name: order.name,
    // Safely limit description to PayPal's 127-character limit
    description: (order.description || "No description").substring(0, 127),
    unit_amount: {
      currency_code: "USD",
      value: (Number(order.price) * MAD_TO_USD_RATE).toFixed(2),
    },
    quantity: (order.quantity || 1).toString(),
    category: "PHYSICAL_GOODS",
    sku: order.sku || order._id.toString(),
  }));

  return mappedItems;
}

// 3. Controller function to handle PayPal order creation
async function createOrder (req, res) {
  try {
    const accessToken = await paypaltoken();
    const items = await mapOrder(req);

    if (!items || items.length === 0) {
      return res.status(400).json({ error: "No orders found for this user." });
    }

    // Precision safe calculations using Cents integer conversion
    const itemTotalCents = items.reduce(
      (sum, item) => sum + Math.round(Number(item.unit_amount.value) * 100) * Number(item.quantity),
      0
    );
    const shippingCents = 1000; // $10.00 in cents

    const itemTotal = (itemTotalCents / 100).toFixed(2);
    const shipping = (shippingCents / 100).toFixed(2);
    const grandTotal = ((itemTotalCents + shippingCents) / 100).toFixed(2);

    const baseURL = process.env.PAYPAL_BASE_URL.replace(/\/$/, '');

    const response = await axios({
      url: `${baseURL}/v2/checkout/orders`,
      method: 'post',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
      data: {
        intent: "CAPTURE",
        purchase_units: [
          {
            invoice_id: `INV-${Date.now()}`,
            amount: {
              currency_code: "USD",
              value: grandTotal,
              breakdown: {
                item_total: {
                  currency_code: "USD",
                  value: itemTotal,
                },
                shipping: {
                  currency_code: "USD",
                  value: shipping,
                },
              },
            },
            items: items,
          },
        ],
        application_context: {
          return_url: "http://localhost:3000/checkoutt",
          cancel_url: "https://example.com",
          user_action: "PAY_NOW",
          shipping_preference: "GET_FROM_FILE"
        }
      },
    });

    const approveLink = response.data.links.find(
      (link) => link.rel === 'approve' || link.rel === 'payer-action'
    );

    return res.json({
      id: response.data.id,
      status: response.data.status,
      approveUrl: approveLink ? approveLink.href : null,
      rawResponse: response.data
    });

  } catch (error) {
    console.error("PayPal Order Creation Error:", error.response?.data || error.message);
    return res.status(500).json({ 
      error: "Failed to create PayPal order", 
      details: error.response?.data || error.message 
    });
  }
};
module.exports = {
  createOrder,
  paypaltoken
};
