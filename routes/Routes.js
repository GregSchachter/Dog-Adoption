const { Router } = require("express");
const Controller = require("../controllers/Controller");
const { auth, checkUser } = require("../middlewares/Auth");

const router = Router();

router.get("/", Controller.home_get);
router.get("/dogs", auth, checkUser, Controller.dogs_get);
router.get("/signup", Controller.signup_get);
router.get("/login", Controller.login_get);
router.get("/register", auth, checkUser, Controller.register_get);
router.get("/logout", Controller.logout_get);
router.get("/:id", checkUser, Controller.user_get);

router.post("/signup", Controller.signup_post);
router.post("/login", Controller.login_post);
router.post("/register", Controller.register_post);

router.patch("/dogs", Controller.dogs_patch);
router.patch("/register", Controller.register_patch);

router.delete("/:id", Controller.user_delete);

module.exports = router;
