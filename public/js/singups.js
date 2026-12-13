const mongoose = require("mongoose");
mongoose.connect(process.env.MONGO_URL)
  .then(() => console.log("Connected"))
  .catch(err => console.log(err));

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },
  password: {
    type: String, 
    required: true
  },
  role: {
    type: String, 
    default: 'user'
  }
});
const User = mongoose.model("User", userSchema);
module.exports = User;