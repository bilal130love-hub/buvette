const express = require('express');
const app = express();
require("dotenv").config();
const User = require("./public/js/singups");
const product = require("./public/js/dashboard");
const Order = require("./public/js/ordershema");
app.set('view engine', 'ejs');
app.use(express.static('public'));
const bcrypt = require('bcrypt');
const multer = require("multer");
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const { createOrder, paypaltoken } = require("./public/js/order");
const { createOorder} = require("./public/js/stripe");
const storage = multer.memoryStorage();
const axios = require('axios');
app.set('trust proxy', 1);


const upload = multer({ storage });


app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());
app.use(express.static('public'));

app.use(async (req, res, next) => {
    res.locals.ordersCount = 0;

    // 1. Try to populate ordersCount whenever a valid token is present
    const token = req.cookies?.auth_token;
    if (token) {
        try {
            const decoded = jwt.verify(token, process.env.JWT_TOKEN);
            const userId = decoded.userId || decoded.id;
            const userOrders = await Order.find({ userid: userId });
            res.locals.ordersCount = userOrders.length;
        } catch (err) {
            res.clearCookie('auth_token');
        }
    }

    // 2. Public pages & assets that don't require login
    const publicRoutes = ['/homepage', '/login', '/signup', '/register'];
    const publicApiRoutes = ['/get-my-data', '/data/clothsstorejson.json'];
    const isImageRoute = req.path.startsWith('/images') || req.path.startsWith('/api/images');
    const isDataRoute = req.path.startsWith('/data');

    if (
        publicRoutes.includes(req.path) ||
        publicApiRoutes.includes(req.path) ||
        isImageRoute ||
        isDataRoute
    ) {
        return next();
    }

    // 3. Protected routes require a valid token
    if (!token || res.locals.ordersCount === 0 && !req.cookies?.auth_token) {
        return res.redirect('/login');
    }

    return next();
});
app.get('/homepage' , (req,res) => {
    res.render('clothstore')
});
app.get('/signup' , (req,res) => {
    res.render('signup')
}); 
app.post('/signup', async (req, res) => {
    try {
        const hashedpassword = await bcrypt.hash(req.body.password, 10)
        const data = {
            email: req.body.email,
            password: hashedpassword
        };

        await User.create(data);
        res.redirect('/login');

    } catch (err) {
        console.log(err);
    }
});
app.get('/login' , (req,res) => {
    res.render('login')
});
app.post('/login', async (req, res) => {
    const check = await User.findOne({ email: req.body.email });
    if (!check) {
        return res.send("cannot find user");
    }
    const isPasswordMatch = await bcrypt.compare(req.body.password, check.password);
    if (!isPasswordMatch) {
        return res.send("details are wrong");
    }
    const payload = { 
        userId: check._id, 
        role: check.role 
    };
    const token = jwt.sign(payload, process.env.JWT_TOKEN, { expiresIn: '1h' });

    res.cookie('auth_token', token, { 
        httpOnly: true, 
        secure: process.env.NODE_ENV === 'production' 
    });
    if (check.role === "admin") {
        return res.redirect("/dashboard");
    }else{
        return res.redirect("/homepage");
    }
});

const requireAuth = (req, res, next) => {
    const token = req.cookies.auth_token;

    if (!token) {
        return res.redirect("/login"); // No token? Go login.
    }

    try {
        // Verify it!
        const decodedData = jwt.verify(token, process.env.JWT_TOKEN);
        req.user = decodedData; // Attach user info to the request
        req.userId = decodedData.userId || decodedData.id;
        next(); // Let them into the route
    } catch (error) {
        // Token is fake or expired
        return res.redirect("/login");
    }
};
app.get('/dashboard', requireAuth, async (req, res) => {
    try {
        const loggedInUser = await User.findById(req.user.userId);

        if (!loggedInUser) {
            return res.redirect("/login");
        }

        // --- NEW SECURITY CHECK ---
        // If they exist but their role is NOT admin, block them
        if (loggedInUser.role !== 'admin') {
            return res.status(403).send("Access Denied: You do not have permission to view this page.");
        }

        // If they pass the check, render the admin dashboard
        res.render("dashboard", { user: loggedInUser }); 

    } catch (error) {
        res.status(500).send("Server Error");
    }
});
app.post('/dashboard' , upload.single("image"), async (req,res) => {
    const productdata= {
        color: req.body.color,
        genre: req.body.genre,
        description: req.body.description,
        name: req.body.name,
        price: req.body.price,
        imageurl: req.body.imgurl
    };
    await product.create(productdata);
    return res.redirect("/dashboard");


});
app.get('/get-my-data', async (req, res) => {
    const allProducts = await product.find({});
    res.json(allProducts); 
});
app.get('/edit/:id', async (req, res) => {
    
    const productId = req.params.id;
    const allProducts = await product.find({});
    const item = allProducts.find(item => item._id.toString() === productId);
    res.render('edit', { item });
});
app.post('/edit/:id', async (req, res) => {
    const productId = req.params.id;
    const updatedData = {
        color: req.body.color,
        genre: req.body.genre,
        description: req.body.description,
        name: req.body.name,
        price: req.body.price,
        imageurl: req.body.imgurl
    };

    await product.findByIdAndUpdate(productId, updatedData);
    res.redirect('/dashboard');
});
// Dedicated endpoint for background Fetch quantity updates
app.post('/orders/edit/:id', async (req, res) => {
  try {
    const orderId = req.params.id;
    const { quantity } = req.body;

    const parsedQuantity = Number(quantity);
    if (isNaN(parsedQuantity) || parsedQuantity < 1) {
      return res.status(400).json({ error: 'Quantity must be at least 1' });
    }

    // Update ONLY the quantity field in MongoDB
    const updatedOrder = await Order.findByIdAndUpdate(
      orderId,
      { quantity: parsedQuantity },
      { returnDocument: 'after'}
    );

    if (!updatedOrder) {
      return res.status(404).json({ error: 'Order item not found' });
    }

    // Return JSON response to fetch()
    res.json({ success: true, quantity: updatedOrder.quantity });
  } catch (err) {
    console.error('Quantity update error:', err);
    res.status(500).json({ error: err.message });
  }
});
app.get('/profileinfo', requireAuth, async (req, res) => {
    const user = await User.findById(req.user.userId);
    res.render('profileinfo', { user: user });
});
app.post('/profileinfo', requireAuth, async (req, res) => {
    try {
        // 1. Grab userId from req.user (matching your requireAuth implementation)
        const userId = req.user.userId; 

        // 2. Prepare the basic data fields
        const updatedData = {
            email: req.body.email
        };

        // 3. Securely handle password updates if a new password was provided
        if (req.body.password && req.body.password.trim() !== "") {
            const salt = await bcrypt.genSalt(10);
            updatedData.password = await bcrypt.hash(req.body.password, salt);
        }

        // 4. Update the User collection (not the 'product' model)
        await User.findByIdAndUpdate(userId, updatedData);

        // 5. Redirect back to the profile page or send a success flag
        res.redirect('/profileinfo');

    } catch (err) {
        console.error(err);
        res.status(500).send("Error updating profile settings.");
    }
});
app.get('/logout', (req, res) => {
  res.clearCookie('auth_token', { path: '/' });
  res.redirect('/homepage');
});
app.get('/checkout',requireAuth, async (req, res) => {
  try {
        const userid = req.user.userId;

        // Filter: Find ONLY orders where the userId field matches
        const userOrders = await Order.find({ userid: userid });

        res.render('checkout', { orders: userOrders });
        // Or if building an API: res.json(userOrders);
    } catch (error) {
        res.status(500).send('Error fetching orders');
    }
});
app.post('/checkout/:id', (req, res) => {
    const orderid= req.params.id
});
app.get('/addproduct/:id', requireAuth, async (req, res) => {
    try {
        const productid = req.params.id;

        const unpaidorder = await product.findById(productid);

        if (!unpaidorder) {
            return res.status(404).json({ message: "Product not found" });
        }

        const orderdetails = {
            userid: req.user.userId,
            name: unpaidorder.name,
            imageurl: unpaidorder.imageurl, 
            price: unpaidorder.price
        };
        await Order.create(orderdetails);

        // Redirect back to the page the user was previously on
        return res.status(204).end();

    } catch (error) { 
        return res.status(500).json({ error: error.message });
    }
});
app.post("/api/stripe/create-order", requireAuth, createOorder);
app.post("/api/paypal/create-order", requireAuth, createOrder);
// Express route for your checkout page
app.get('/checkoutt', async (req, res) => {
  // Express automatically extracts "5O190127TN364715T" from the URL
  const orderId = req.query.token;

  // TRIGGER 1: Customer coming back from PayPal (token EXISTS)
  if (orderId) {
    try {
      const accessToken = await paypaltoken();
      const baseURL = process.env.PAYPAL_BASE_URL.replace(/\/$/, '');

      // Capture the payment immediately right here on the server
      const response = await axios({
        url: `${baseURL}/v2/checkout/orders/${orderId}/capture`,
        method: 'post',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (response.data.status === 'COMPLETED') {
        // Payment finished! Show the user their order receipt.
        res.redirect('/checkout')
      }
    } catch (error) {
      console.error('Capture Error:', error.response?.data || error.message);
      return res.render('checkout', { error: 'Payment capture failed.' });
    }
}
});
app.post('/delete-order/:id', async (req, res) => {
  const orderId = req.params.id;
  
  // Database code runs on the server
  await Order.findByIdAndDelete(orderId);
  
  // Refresh the page with updated orders
  res.redirect('/checkout'); 
});
app.get('/productpage/:id', async (req, res) => {
  const productid = req.params.id;
  const Product = await product.findById(productid);
  const genre = Product.genre;
  const otherProd = await product.find({
    _id: { $ne: Product._id },
    genre: genre
  });

  res.render("productpage", { product: Product, otherprod: otherProd });
});
app.get('/', (req, res) => {
  res.redirect('/homepage');
});
app.get('/burger', async (req, res) => {
  res.render("burger",);
});
app.get('/sandwich', async (req, res) => {
  res.render("sandwitch",);
});
app.get('/drink', async (req, res) => {
  res.render("drink",);
});
app.get('/biryani', async (req, res) => {
  res.render("biryani",);
});
app.get('/tacos', async (req, res) => {
  res.render("tacos",);
});
app.get('/shawarma', async (req, res) => {
  res.render("shawarma",);
});
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});