const Order = require("./ordershema");
const stripe = require('stripe')(process.env.STRIPE_SECRET);

async function findOrder(req) {
  const userId = req.userId;
  
  if (!userId) {
    throw new Error("Missing userId on request.");
  }

  const userOrders = await Order.find({ userid: userId });
  return userOrders;
}

// Convert DB orders directly into Stripe line_items
async function mapOrder(req) {
  const orders = await findOrder(req);

  return orders.map((order) => ({
    price_data: {
      currency: 'mad',
      product_data: {
        name: order.name,
      },
      unit_amount: (order.price || 50) * 100, // Amount in cents
    },
    quantity: order.quantity || 1,
  }));
}

// Controller function to handle Stripe Checkout session creation
async function createOorder(req, res) {
  try {
    const lineItems = await mapOrder(req);

    if (!lineItems.length) {
      return res.status(400).json({ error: "No orders found for this user." });
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: lineItems,
      mode: 'payment',
      success_url: `${process.env.BASE_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.BASE_URL}/cancel`,
    });

    return res.json({ url: session.url });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}

module.exports = {
  createOorder,
};