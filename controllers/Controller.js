const User = require("../models/User");
const Dog = require("../models/Dog");
const jwt = require("jsonwebtoken");
const { getDb } = require("../db");
const { ObjectId, SeverityLevel } = require("mongodb");
require("dotenv").config();
const secret = process.env.JWT_SECRET;

// Errors
const handleError = (err) => {
  console.log(err.message);
  let errors = { description: "" };

  if (err.code === 11000) {
    errors.description = "That username is already registered";
    return errors;
  }

  if (err.message === "Cant adopt dogs you registered") {
    errors.description = "You cannot adopt dogs that you registered";
  }

  if (err.message === "incorrect username") {
    errors.description = "That username is not registered";
  }

  if (err.message === "incorrect password") {
    errors.description = "Incorrect password";
  }

  if (err.message.includes("user validation failed")) {
    Object.values(err.errors).forEach(({ properties }) => {
      errors.description = "Please enter a username and a password";
    });
  }

  if (err.message.includes("dog validation failed")) {
    Object.values(err.errors).forEach(({ properties }) => {
      errors.description = "Please enter a name and a description";
    });
  }
  return errors;
};

// JWT Token
const createToken = (id) => {
  return jwt.sign({ id }, secret, {
    expiresIn: 86400,
  });
};

// Get
module.exports.home_get = (req, res) => {
  res.redirect("/dogs");
};

module.exports.dogs_get = async (req, res) => {
  try {
    const dogs = await Dog.find({});
    res.status(200).render("Dogs", { dogs });
  } catch (err) {
    res.status(500).json({ error: "Could not fetch the data" });
  }
};

module.exports.signup_get = (req, res) => {
  res.render("Signup", { user: req.user });
};

module.exports.login_get = (req, res) => {
  res.render("Login", { user: req.user });
};

module.exports.register_get = (req, res) => {
  res.render("Register");
};

module.exports.user_get = (req, res) => {
  const regPage = req.query.reg_page || 0;
  const regLimit = 4;
  const regSkip = regPage * regLimit;

  const adoptPage = req.query.adopt_page || 0;
  const adoptLimit = 5;
  const adoptSkip = adoptPage * adoptLimit;

  let adoptedFilter = {};
  if (req.query.adopted_filter === "true") adoptedFilter = { adopted: true };
  else if (req.query.adopted_filter === "false")
    adoptedFilter = { adopted: false };

  if (ObjectId.isValid(req.params.id)) {
    User.findOne({ _id: new ObjectId(req.params.id) })
      .populate({
        path: "registered_dogs",
        select: "name description adopted",
        match: adoptedFilter,
        options: { skip: regSkip, limit: regLimit },
      })
      .populate({
        path: "adopted_dogs",
        select: "name description",
        options: { skip: adoptSkip, limit: adoptLimit },
      })
      .then((user) => {
        res.status(200).render("UserID", {
          name: user.username,
          reg_dogs: user.registered_dogs,
          adopt_dogs: user.adopted_dogs,
          pagination: {
            registered: {
              currPage: regPage,
              limit: regLimit,
            },
            adopted: {
              currPage: adoptPage,
              limit: adoptLimit,
            },
          },
        });
      })
      .catch((err) => {
        console.log(err);
        res.status(500).json({ error: "Could not fetch the user" });
      });
  } else {
    res.status(500).json({ error: "Not a valid ID" });
  }
};

module.exports.logout_get = (req, res) => {
  res.cookie("jwt", "", { maxAge: 1 });
  res.redirect("/login");
};

// Post
module.exports.signup_post = async (req, res) => {
  const { username, password } = req.body;

  try {
    const user = await User.create({ username, password });
    const token = createToken(user._id);
    res.cookie("jwt", token, { httpOnly: true, maxAge: 86400 * 1000 });
    res.status(201).json({ user: user._id });
  } catch (err) {
    const error = handleError(err);
    console.log(error);
    res.status(400).json({ error });
  }
};

module.exports.login_post = async (req, res) => {
  const { username, password } = req.body;

  try {
    const user = await User.login(username, password);
    const token = createToken(user._id);
    await res.cookie("jwt", token, { httpOnly: true, maxAge: 86400 * 1000 });
    res.status(201).json({ user });
  } catch (err) {
    const error = handleError(err);
    console.log(error);
    res.status(400).json({ error });
  }
};

module.exports.register_post = async (req, res) => {
  const { name, description } = req.body;
  const token = req.cookies.jwt;
  const user = jwt.verify(token, secret).id;

  try {
    const dog = await Dog.create({
      name,
      description,
      adopted: false,
      registered_by: user,
    });
    res.status(201).json({ dog: dog._id });
  } catch (err) {
    const error = handleError(err);
    console.log(error);
    res.status(400).json({ error });
  }
};

// Patch
module.exports.dogs_patch = async (req, res) => {
  const { dog } = req.body;
  const token = req.cookies.jwt;
  const user = jwt.verify(token, secret).id;

  try {
    const currDog = await Dog.findById(dog).select("registered_by");
    const originalOwner = currDog.registered_by.toString();
    if (originalOwner === user) {
      throw Error("Cant adopt dogs you registered");
    }
    const updatedUser = await User.findByIdAndUpdate(
      { _id: user },
      { $push: { adopted_dogs: dog } },
      { new: true }
    );
    const updatedDog = await Dog.findByIdAndUpdate(
      { _id: dog },
      { adopted: true },
      { new: true }
    );
    res
      .status(201)
      .json({ updatedUser: updatedUser.username, updatedDog: updatedDog.name });
  } catch (err) {
    const error = handleError(err);
    console.log(error);
    res.status(400).json({ error });
  }
};

module.exports.register_patch = async (req, res) => {
  const { dog } = req.body;
  const token = req.cookies.jwt;
  const user = jwt.verify(token, secret).id;

  try {
    const updatedUser = await User.findByIdAndUpdate(
      { _id: user },
      { $push: { registered_dogs: dog } },
      { new: true }
    );
    res.status(201).json({ updatedUser: updatedUser._id });
  } catch (err) {
    const error = handleError(err);
    console.log(error);
    res.status(400).json({ error });
  }
};

// Delete
module.exports.user_delete = async (req, res) => {
  const { dog } = req.body;
  try {
    const deletedDog = await Dog.findByIdAndDelete(dog);
    res.status(201).json({ deletedDog: deletedDog });
  } catch (err) {
    const error = handleError(err);
    console.log(error);
    res.status(400).json({ error });
  }
};
