const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const dogSchema = new Schema({
  name: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  registered_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  adopted: {
    type: Boolean,
    required: true,
  },
  adopted_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
});

const Dog = mongoose.model("dog", dogSchema);

module.exports = Dog;
