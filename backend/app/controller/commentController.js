import db from "../models/index.js";
import service from '../utils/service.js'
const Comment = db.CommentModel
const User = db.UserModel

export const createComment = async (req, res) => {
  try {
    delete req.body.fullname
    delete req.body.created_date
    await Comment.create({
      ...req.body, created_by: req.user.id, is_visible: false
    });
    res.json({ msg: "کامنت با موفقیت ثبت شد", status: 201 })

  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getComments = async (req, res) => {
  try {
    
    let comments = await db.db.query(`
        SELECT 
            Co.*, 
            Us.fullname,
          Re.name as restaurant_name
        FROM 
            public."Comment" AS Co
        INNER JOIN 
            public."Users" AS Us
        ON 
            Co.created_by = Us.id
        INNER JOIN 
            public."restaurant" AS Re
        ON 
            Co.restaurant_id = Re.id

       `)
    res.json(comments[0]);
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getCommentsByRestaurantId = async (req, res) => {
  try {

    let comments = await db.db.query(`
     SELECT 
          Co.*, 
          Us.fullname 
      FROM 
          public."Comment" as Co
      INNER JOIN 
          public."Users" as Us
      ON 
          Co.created_by = Us.id
      WHERE 
          Co.restaurant_id = ${req.params.id} 
          AND Co.is_visible = true;


      `)
    res.json(comments[0]);
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const updateComment = async (req, res) => {
  const user = await Comment.update(req.body, { where: { id: req.params.id } });
  res.json({ message: user })
};
