import express from "express";
import {createComment,getComments, getCommentsByRestaurantId,updateComment } from "../controller/commentController.js";
import jwt from "../utils/jwt.js";

const router = express.Router();


/**
 * @swagger
 * /create-comment:
 *   post:
 *     summary: create-comment
 *     description: login user.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               comment:
 *                 type: string
 *               restaurant_id:
 *                 type: integer
 *           example:
 *             comment: 'this restaurant is good'
 *             restaurant_id: 2
 *     responses:
 *       '201':
 *         description: create-comment.
 */
router.post(jwt.everyOneRoutes.createComment, jwt.auth, createComment);

/**
 * @swagger
 * /comment-by-restaurant-id/{id}:
 *   get:
 *     summary: comment-by-restaurant-id
 *     description: comment-by-restaurant-id.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: ID of the restaurant
 *         schema:
 *           type: integer
 *     responses:
 *       '201':
 *         description: comment-by-restaurant-id.
 */
router.get(jwt.everyOneRoutes.getCommentsByRestaurantId, jwt.auth, getCommentsByRestaurantId);

/**
 * @swagger
 * /comments:
 *   get:
 *     summary: comments
 *     description: comments.
 *     responses:
 *       '201':
 *         description: comments.
 */
router.get(jwt.adminRoutes.comments, jwt.auth, getComments);
/**
 * @swagger
 * /update-comment/{id}:
 *   put:
 *     summary: update-comment
 *     description: login user.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: ID of the approval to update
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               is_visible:
 *                 type: bool
 *           example:
 *             is_visible: true
 *     responses:
 *       '201':
 *         description: update the comment.
 */
router.put(jwt.adminRoutes.updateComment, jwt.auth, updateComment);



export default router;
