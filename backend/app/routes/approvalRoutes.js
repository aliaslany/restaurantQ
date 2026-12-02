import express from "express";
import { getApprovals,updateApproval } from "../controller/approvalController.js";
import jwt from "../utils/jwt.js";

const router = express.Router();


/**
 * @swagger
 * /approval:
 *   get:
 *     summary: Get all approvals
 *     description: Retrieve a list of all approval.
 *     responses:
 *       '200':
 *         description: A list of approvals.
 */

router.get(jwt.adminRoutes.approval,jwt.auth, getApprovals);


/**
 * @swagger
 * /approval/{id}:
 *   put:
 *     summary: Update a approval by ID
 *     description: Update an existing approval with the provided data.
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
 *               is_approved:
 *                 type: bool
 *     responses:
 *       '200':
 *         description: The updated approval.
 *       '404':
 *         description: approval not found.
 */
router.put(jwt.adminRoutes.approvalById,jwt.auth, updateApproval)


export default router;
