import { where } from "sequelize";
import db from "../models/index.js";
const Question = db.Question
const Restaurant = db.Restaurant
const Category = db.Category
const QuestionType = db.QuestionType
const User = db.UserModel
export const getQuestion = async (req, res) => {
  try {
    const response = await Question.findAll();
    res.json(response);
  } catch (error) {    
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getQuestionByOrderAndGroup = async (req, res) => {
  try {
    const response = await Question.findOne({ where: { order: req.query.order, group: req.query.group } });
    res.json(response);
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getQuestionByRestaurantId = async (req, res) => {
  try {
    let isExpertOrAdmin = false;
    if(req.user.isExpert || req.user.isAdmin){
      isExpertOrAdmin = true
    }
    const restaurant = await Restaurant.findOne({ where: { id: parseInt(req.params.id) } })
    const category = await Category.findOne({ where: { id: restaurant.category_id } })
    const questionTypes = await QuestionType.findAll({ where: { category_id: category.id } })
    const response = await Question.findAll({ where: { type_id: { [db.Sequelize.Op.in]: questionTypes.map((x) => x.id) } , expert: isExpertOrAdmin } });
    res.json(response);
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' , status:500});
  }
}
