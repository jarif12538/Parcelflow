import {Router} from "express";
import { createParcelAssignment,getParcelAssignments,getParcelAssignmentById} from "./parcelassig.controller";

const router = Router();

router.post('/', createParcelAssignment);
router.get('/', getParcelAssignments);
router.get('/:id', getParcelAssignmentById);

export default router;