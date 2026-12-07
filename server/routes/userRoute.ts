import express from "express";
import { changePassword, isAuth, login, logout, register, updateProfile } from "../controllers/userController.js";
import authUser from "../middlewares/authUser.js";

const userRouter = express.Router();

userRouter.post('/register', register);
userRouter.post('/login', login);
userRouter.get('/is-auth', authUser, isAuth);
userRouter.get('/logout', authUser, logout);
userRouter.put('/profile', authUser, updateProfile);
userRouter.put('/password', authUser, changePassword);

export default userRouter;
