import express from "express";
import {getQuestionType} from "../controller/questionTypeController.js";
import jwt from "../utils/jwt.js";

const router = express.Router();

/**
 * @swagger
 * /getQuestionType:
 *   get:
 *     summary: Get Question Types
 *     description: Retrieve Question Types.
 *     responses:
 *       '200':
 *         description: A list of Question Types.
 */
router.get(jwt.everyOneRoutes.getQuestionType,jwt.auth, getQuestionType);


export default router;
