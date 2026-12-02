import express from "express";
import { deleteRestaurant, getRestaurants, getRestaurant, saveRestaurant, updateRestaurant, getRestaurantByCategory ,getRestaurantsWordSearch} from "../controller/restaurantController.js";
import jwt from "../utils/jwt.js";

const router = express.Router();


/**
 * @swagger
 * /restaurants:
 *   get:
 *     summary: Get all restaurants
 *     description: Retrieve a list of all restaurants.
 *     responses:
 *       '200':
 *         description: A list of restaurants.
 */
router.get(jwt.everyOneRoutes.restaurants,jwt.auth, getRestaurants);


/**
 * @swagger
 * /restaurantSearch:
 *   get:
 *     summary:  search restaurants by word
 *     description: Retrieve a list of similar restaurants.
*     parameters:
 *       - in: query
 *         name: searchInput
 *         required: true
 *         description: any text about restaurant to search
 *         schema:
 *           type: string
 *     responses:
 *       '200':
 *         description: related restaurants.
 *       '404':
 *         description: Restaurant not found.
 */
router.get(jwt.everyOneRoutes.restaurantSearch,jwt.auth, getRestaurantsWordSearch);


/**
 * @swagger
 * /restaurant/{id}:
 *   get:
 *     summary: Get a restaurant by ID
 *     description: Retrieve a single restaurant by its ID.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: ID of the restaurant to retrieve
 *         schema:
 *           type: integer
 *     responses:
 *       '200':
 *         description: A single restaurant.
 *       '404':
 *         description: Restaurant not found.
 */
router.get(jwt.everyOneRoutes.restaurantById,jwt.auth, getRestaurant);


/**
 * @swagger
 * /restaurant:
 *   post:
 *     summary: Create a new restaurant
 *     description: Create a new restaurant with the provided data.
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               image:
 *                 type: string
 *                 format: binary
 *               url:
 *                 type: string
 *               latitude:
 *                 type: number
 *               longitude:
 *                 type: number
 *           example:
 *             name: "Restaurant Name"
 *             image: "restaurant.jpg"
 *             url: "https://restaurant.com"
 *             latitude: 123.456
 *             longitude: 456.789
 *     responses:
 *       '201':
 *         description: The newly created restaurant.
 */
router.post(jwt.everyOneRoutes.restaurant,jwt.auth, saveRestaurant);



/**
 * @swagger
 * /restaurant/{id}:
 *   put:
 *     summary: Update a restaurant by ID
 *     description: Update an existing restaurant with the provided data.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: ID of the restaurant to update
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               image:
 *                 type: string
 *               url:
 *                 type: string
 *               latitude:
 *                 type: number
 *               longitude:
 *                 type: number
 *           example:
 *             name: "Updated Restaurant Name"
 *             image: "updated-restaurant.jpg"
 *             url: "https://updated-restaurant.com"
 *             latitude: 123.456
 *             longitude: 456.789
 *     responses:
 *       '200':
 *         description: The updated restaurant.
 *       '404':
 *         description: Restaurant not found.
 */
router.put(jwt.everyOneRoutes.restaurantById,jwt.auth, updateRestaurant);



/**
 * @swagger
 * /restaurant/{id}:
 *   delete:
 *     summary: Delete a restaurant by ID
 *     description: Delete an existing restaurant by its ID.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: ID of the restaurant to delete
 *         schema:
 *           type: integer
 *     responses:
 *       '200':
 *         description: Restaurant deleted successfully.
 *       '404':
 *         description: Restaurant not found.
 */
router.delete(jwt.everyOneRoutes.restaurantById,jwt.auth, deleteRestaurant);

/**
 * @swagger
 * /restaurants/category/{id}:
 *   get:
 *     summary: get a restaurant ByCategory
 *     description: get an existing restaurant by ByCategory
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: ID of the category
 *         schema:
 *           type: integer
 *     responses:
 *       '200':
 *         description: Restaurant deleted successfully.
 *       '404':
 *         description: Restaurant not found.
 */
router.get(jwt.everyOneRoutes.restaurantsByCategoryId,jwt.auth, getRestaurantByCategory)


export default router;
