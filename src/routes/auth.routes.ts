import { Router } from "express";
import { me, signIn, signUp } from "../controllers/auth.controller.js";
import authenticate from "../middleware/authenticate.js";

const router = Router();

router.post("/signup", signUp);
router.post("/signin",signIn)
router.get("/me", authenticate, me);

export default router;
