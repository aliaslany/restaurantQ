import express from "express";
import {getSearchResult, calculatingResult} from "../controller/CalculatedResultsController.js";
import jwt from "../utils/jwt.js";

const router = express.Router();

/**
 * @swagger
 * /getSearchResult:
 *   get:
 *     summary: Get search results with Average greater than specified value
 *     parameters:
 *       - in: query
 *         name: avarage_type
 *         required: false
 *         schema:
 *              type: array
 *              format: double
 *              description: "The average threshold for filtering results. Returns entries with Average greater than this value."
 *     responses:
 *          200:
 *            description: A list of filtered results
 */
router.get(jwt.everyOneRoutes.getSearchResult,jwt.auth, getSearchResult);

/**
 * @swagger
 * /calculating-result:
 *   post:
 *     summary: calculating answers 
 *     responses:
 *          200:
 *            description: answers were calculated
 */
router.get(jwt.adminRoutes.calculatingResult,jwt.auth, calculatingResult);


export default router;



// summary: Get search results with Average greater than specified value
// parameters:
//   - name: average
//     in: query
//     required: true
//     schema:
//       type: number
//       description: "The average threshold for filtering results. Returns entries with Average greater than this value."
// responses:
//   200:
//     description: A list of filtered results
//     content:
//       application/json:
//         schema:
//           type: array
//           items:
//             type: object
//             properties:
//               id:
//                 type: integer
//                 example: 1
//               Average:
//                 type: number
//                 example: 5.5