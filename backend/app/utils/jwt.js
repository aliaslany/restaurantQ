import db from '../models/index.js'
import passport_jwt from "passport-jwt";
import service from '../utils/service.js'

var opts = {};

opts.jwtFromRequest = passport_jwt.ExtractJwt.fromAuthHeaderWithScheme('JWT');
opts.secretOrKey = "!_^secret.casl.authorization?!";
opts.issuer = 'CASL.Express';
opts.audience = 'casl.io';

const everyOneRoutes = {
  getSearchResult: '/getSearchResult',
  category: '/category',
  categories: '/categories',
  foodRestaurant: '/foodRestaurant',
  allfoodRestaurant: '/allfoodRestaurant',
  foodRestaurantById: '/foodRestaurant/:id',
  allfood: '/allfood',
  foodById: '/food',
  food: '/food',
  foodById: '/food/:id',
  getQuestionType: '/getQuestionType',
  restaurant: "/restaurant",
  restaurants: "/restaurants",
  restaurantSearch: '/restaurantSearch',
  restaurantById: '/restaurant/:id',
  restaurantsByCategoryId: '/restaurants/category/:id',
  questionByRestaurantId: '/question-by-restaurant-id/:id',
  addingListOfAnswers: '/adding-list-of-answers',
  didUserAnswer: '/did-user-answer/restaurant-id/:id',
  userDetail: '/user-detail',
  getCommentsByRestaurantId: '/comment-by-restaurant-id/:id',
  createComment: '/create-comment'

}

const adminAndExpertsRoutes = {
  answer: '/answer',
  question: '/question',
  questionGroupOrder: '/question-group-order',
}
const adminRoutes = {
  approval: '/approval',
  approvalById: '/approval/:id',
  answerForApproval: '/answer-for-approval',
  calculatingResult: '/calculating-result',
  categoryById: '/category/:id',
  categoryCreate: '/category-create',
  updateComment: '/update-comment/:id',
  comments: '/comments'
}
const convertParamToUrl = (url, req) => {
  let splitedUrl = url.split('/')
  let param = { key: Object.keys(req.params)[0], value: req.params[Object.keys(req.params)[0]] }
  for (let i = 0; i < splitedUrl.length; i++) {
    const element = splitedUrl[i];
    if (element == param.value) {
      splitedUrl[i] = `:${param.key}`
    }
  }
  return splitedUrl.join('/')
}
const whichRoute = (req) => {
  let url = req.originalUrl

  if (Object.keys(req.query).length) {
    url = req.originalUrl.split('?')[0]
  }
  if (Object.keys(req.params).length) {
    url = convertParamToUrl(url, req)
  }

  for (const key in adminAndExpertsRoutes) {
    if (Object.prototype.hasOwnProperty.call(adminAndExpertsRoutes, key)) {
      const element = adminAndExpertsRoutes[key];
      if (url == element) {
        return 'admin-expert'
      }
    }
  }
  for (const key in everyOneRoutes) {
    if (Object.prototype.hasOwnProperty.call(everyOneRoutes, key)) {
      const element = everyOneRoutes[key];
      if (url == element) {
        return 'everyone'
      }
    }
  }
  for (const key in adminRoutes) {
    if (Object.prototype.hasOwnProperty.call(adminRoutes, key)) {
      const element = adminRoutes[key];
      if (url == element) {
        return 'admin'
      }
    }
  }
}
const auth = async (req, res, next) => {
  try {
    const access = whichRoute(req)
    if (!req.headers.authorization) {
      return forbidden(res)
    }
    let payload = service.verifyToken(req.headers.authorization.split(' ')[1])
    const result = await db.UserModel.findOne({ where: { username: payload.user.username } });
    if (!result) {
      return forbidden(res);
    }

    if (!result.isAdmin) {
      if ((result.isExpert && ['admin'].includes(access)) || !access) {
        return forbidden(res);
      }

      if ((result.isCustomer && ['admin-expert', 'admin'].includes(access)) || !access) {
        return forbidden(res);
      }
    }

    req.user = result
    return next(null, result);

  } catch {

  }
}
const forbidden = (res) => {
  return res.status(500).json({ message: "forbidden" })
}
export default { auth, everyOneRoutes, adminAndExpertsRoutes, adminRoutes };
