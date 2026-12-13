const mongoose = require("mongoose");
mongoose.connect(process.env.MONGO_URL)
  .then(() => console.log("Connected"))
  .catch(err => console.log(err));

const productSchema = new mongoose.Schema({
  description: {
    type: String,
    required: true,
    lowercase: true
  },
  genre: {
    type: String,
    required: true,
    lowercase: true
  },
  color: {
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
  imageurl: {
    type: String,
    required: true,
  }
});
const product = mongoose.model("product", productSchema);
module.exports = product;