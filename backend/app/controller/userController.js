import db from "../models/index.js";
import service from '../utils/service.js'
const User = db.UserModel

export const Login = async (req, res) => {
  try {
    let user = await User.findOne({ where: { username: req.body.username } });
    if (user && user.password == req.body.password) {
      user = JSON.stringify(user)
      user = JSON.parse(user)
      delete user.delete
      delete user.password
      delete user.updatedAt
      delete user.version
      delete user.isExpert
      delete user.isAdmin
      delete user.deletedAt
      delete user.createdAt
      delete user.isCustomer
      const token = service.createToken(req, res, user);
      res.json(token);
    } else {
      res.status(404).json({ error: "this user didn't register" });
    }
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const userDetail = async (req, res) => {
  try {
    let user = await User.findOne({ where: { id: req.user.id } });
    user = JSON.stringify(user)
    user = JSON.parse(user)
    delete user.delete
    delete user.password
    delete user.updatedAt
    delete user.version
    delete user.deletedAt
    delete user.createdAt

    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const Register = async (req, res) => {
  let user = await User.findOne({ where: { username: req.body.username } });
  if (!user) {
    const user = await User.create({
      fullname: req.body.fullname,
      username: req.body.username,
      password: req.body.password,
      isAdmin: false,
      isExpert: false,
      isCustomer: true
    });
    res.json(user)
  }else{
    res.json({message:'کاربری با این نام کاربری قبلا ثبت نام کرده'})
  }
};
