import {Router} from "express";
import {/*createUser,*/ getUsers ,getUserById,updateUserById, deleteUserById } from "./user.controller.js";

const userRouter = Router();

userRouter.get('/', getUsers);
userRouter.get('/:id', getUserById);
//userRouter.post('/', createUser);
userRouter.put('/:id', updateUserById);
userRouter.delete('/:id', deleteUserById);

export default userRouter;