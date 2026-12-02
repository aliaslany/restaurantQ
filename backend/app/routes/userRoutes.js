import express from "express";
import {Login, Register, userDetail } from "../controller/userController.js";
import jwt from "../utils/jwt.js";

const router = express.Router();


/**
 * @swagger
 * /login:
 *   post:
 *     summary: login user
 *     description: login user.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               username:
 *                 type: string
 *               password:
 *                 type: string
 *           example:
 *             username: aliAslani
 *             password: "12321"
 *     responses:
 *       '201':
 *         description: The newly created answer.
 */
router.post("/login", Login);

/**
 * @swagger
 * /user-detail:
 *   get:
 *     summary: detail user
 *     description: detail user.
 *     responses:
 *       '201':
 *         description: The newly created answer.
 */
router.get(jwt.everyOneRoutes.userDetail, jwt.auth, userDetail);

/**
 * @swagger
 * /register:
 *   post:
 *     summary: register a new user
 *     description: register a new user with the provided data.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               fullname:
 *                 type: string
 *               username:
 *                 type: string
 *               password:
 *                 type: string
 *           example:
 *             fullname: "aliAslani"
 *             username: "aliAslani"
 *             password: "12321"
 * 
 *     responses:
 *       '201':
 *         description: The newly created answer.
 */
router.post("/register", Register);



export default router;
