import express from "express";
import { getAnswers, createAnswer, addingListOfAnswers, didUserAnswer,getAnswersForApproval } from "../controller/answerController.js";
import jwt from "../utils/jwt.js";

const router = express.Router();


/**
 * @swagger
 * /answer:
 *   get:
 *     summary: Get all answers
 *     description: Retrieve a list of all answers.
 *     responses:
 *       '200':
 *         description: A list of answers.
 */

router.get(jwt.adminAndExpertsRoutes.answer,jwt.auth, getAnswers);

/**
 * @swagger
 * /answer-for-approval:
 *   get:
 *     summary: Get search results with Average greater than specified value
 *     parameters:
 *       - in: query
 *         name: user_id
 *         required: true
 *         schema:
 *              type: number
 *       - in: query
 *         name: restaurant_id
 *         required: true
 *         schema:
 *              type: number
 *       - in: query
 *         name: isExpectation
 *         required: true
 *         schema:
 *              type: boolean
 *     responses:
 *       '200':
 *         description: A list of answers.
 */

router.get(jwt.adminRoutes.answerForApproval,jwt.auth, getAnswersForApproval);



/**
 * @swagger
 * /answer:
 *   post:
 *     summary: Create a new answer
 *     description: Create a new answer with the provided data.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               user_id:
 *                 type: string
 *               expert:
 *                 type: boolean
 *               question_id:
 *                 type: integer
 *               answer:
 *                 type: integer
 *               isExpectation:
 *                 type: boolean
 *           example:
 *             user_id: "asd5as987fas64"
 *             expert: True
 *             question_id: 2
 *             answer: 4
 *             isExpectation: True
 *     responses:
 *       '201':
 *         description: The newly created answer.
 */
router.post(jwt.adminAndExpertsRoutes.answer,jwt.auth, createAnswer);
/**
 * @swagger
 * /adding-list-of-answers:
 *   post:
 *     summary: Create a list of answers
 *     description: Create a list of answers for a specific restaurant.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               restaurant_id:
 *                 type: integer
 *                 description: The ID of the restaurant.
 *               answers:
 *                 type: array
 *                 items:
 *                   type: object
 *                   additionalProperties:
 *                     type: integer
 *               isExpectation:
 *                 type: boolean
 *           example:
 *             restaurant_id: 1
 *             answers: [
 *                 { "2": 3 },
 *                 { "4": 2 },
 *                 { "6": 4 }
 *               ]
 *     responses:
 *       '201':
 *         description: The newly created list of answers.
 */



router.post(jwt.everyOneRoutes.addingListOfAnswers,jwt.auth, addingListOfAnswers);
/**
 * @swagger
 * /did-user-answer/restaurant-id/{id}:
 *   get:
 *     summary: did this user answer the questions
 *     description: did this user answer the questions
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: ID of the restaurant food item to delete
 *         schema:
 *           type: integer
 *       - in: query
 *         name: isExpectation
 *         required: true
 *         description: order of the question
 *         schema:
 *           type: boolean
 *       
 *     responses:
 *       '200':
 *         description: Restaurant food item deleted successfully.
 *       '404':
 *         description: Restaurant food item not found.
 */

router.get(jwt.everyOneRoutes.didUserAnswer, jwt.auth, didUserAnswer)
export default router;
