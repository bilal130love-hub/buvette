const mongoose = require("mongoose");
mongoose.connect(process.env.MONGO_URL)
  .then(() => console.log("Connected"))
  .catch(err => console.log(err));

const orderSchema = new mongoose.Schema({
  userid: {
    type: String,
    required: true,
    lowercase: true
  },
  name: {
    type: String,
    required: true,
    lowercase: true
  },
  price: {
    type: Number, 
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
    default: 1
  },
  imageurl: {
    type: String,
    required: true,
  }
});
const order = mongoose.model("order", orderSchema);
module.exports = order;