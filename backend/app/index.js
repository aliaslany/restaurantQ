import express from "express";
import fileUpload from "express-fileupload";
import cors from "cors";
import swaggerSetup from './swagger.js';
// import passport from "./utils/jwt.js";
import restaurantRoutes from "../app/routes/restaurantRoutes.js";
import categoryRoutes from "../app/routes/categoryRoutes.js";
import foodRestaurantRoutes from "../app/routes/foodRestaurantRoutes.js";
import foodRoutes from "../app/routes/foodRoutes.js";
import questionRoutes from "../app/routes/questionRoutes.js";
import answerRoutes from "../app/routes/answerRoutes.js";
import CalculatedResultsRouts from "../app/routes/CalculatedResultsRouts.js";
import questionTypeRouts from "../app/routes/questionTypeRouts.js";
import userRoutes from "../app/routes/userRoutes.js";
import approvalRoutes from "../app/routes/approvalRoutes.js";
import commentRoutes from "../app/routes/commentRoutes.js";
import db from "../app/models/index.js";

const app = express();
app.use(cors());
app.use(express.json());
app.use(fileUpload());

app.use(userRoutes);
swaggerSetup(app);
app.use(restaurantRoutes);
app.use(categoryRoutes);
app.use(foodRestaurantRoutes);
app.use(foodRoutes);
app.use(approvalRoutes);
app.use(questionRoutes);
app.use(answerRoutes);
app.use(CalculatedResultsRouts);
app.use(questionTypeRouts);
app.use(commentRoutes)
app.use(express.static("public"));


//delete codes after async if you want to implement the search somewhere else
db.db.sync({alter: true}).then(async () => {
    console.log("Connect To DataBase.....")
}).catch((ex) => {
    console.log(`Can Not Connect To DataBase ${ex.message}`)
})
app.listen(5080, console.log("Server is running"));
