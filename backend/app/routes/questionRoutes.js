import express from "express";
import { getQuestion,getQuestionByOrderAndGroup, getQuestionByRestaurantId } from "../controller/questionController.js";
import jwt from "../utils/jwt.js";

const router = express.Router();


/**
 * @swagger
 * /question:
 *   get:
 *     summary: Get all Question
 *     description: Retrieve a list of all Question.
 *     responses:
 *       '200':
 *         description: A list of Question.
 */
router.get(jwt.adminAndExpertsRoutes.question,jwt.auth, getQuestion);

/**
 * @swagger
 * /question-group-order:
 *   get:
 *     summary: Get One Question
 *     description: Retrieve a list of all Question.
 *     parameters:
 *       - in: query
 *         name: group
 *         required: true
 *         description: group of the question
 *         schema:
 *           type: string
 *       - in: query
 *         name: order
 *         required: true
 *         description: order of the question
 *         schema:
 *           type: integer
 *     responses:
 *       '200':
 *         description: A list of Question.
 */
router.get(jwt.adminAndExpertsRoutes.questionGroupOrder,jwt.auth, getQuestionByOrderAndGroup);

/**
 * @swagger
 * /question-by-restaurant-id/{id}:
 *   get:
 *     summary: Get Question by Restaurant Id
 *     description: Retrieve a list of Question by RestaurantId.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: RestaurantId
 *         schema:
 *           type: integer
 *     responses:
 *       '200':
 *         description: Retrieve a list of Question by RestaurantId.
 */
router.get(jwt.everyOneRoutes.questionByRestaurantId,jwt.auth, getQuestionByRestaurantId);

export default router;
