import { where, Op } from "sequelize";
import db from "../models/index.js";
const Answer = db.Answer
const Approval = db.ApprovalModel
const Question = db.Question



export const getAnswers = async (req, res) => {
  try {
    const response = await Answer.findAll();
    res.json(response);
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });

  }
};

export const createAnswer = async (req, res) => {
  try {
    const { user_id, expert, question_id, answer, isExpectation } = req.body;
    let user_obj = { user_id, expert, question_id }

    if (isExpectation) {
      user_obj['answer_expectation'] = answer
    } else {
      user_obj['answer_perception'] = answer
    }
    const _answer = await Answer.create(user_obj);
    res.status(201).json(_answer);
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const addingListOfAnswers = async (req, res) => {

  try {
    const { restaurant_id, answers, isExpectation } = req.body;
    const user = req.user

    // if answer expectation is inserted just go and edit answer perception if it's not go and do it vice versa 
    const isThereAnswer = await isExpectationOrPerceptionQuery(restaurant_id, !isExpectation, user)

    for (let i = 0; i < answers.length; i++) {
      const element = answers[i];
      let expert = user.isExpert
      if (user.isAdmin) {
        expert = true
      }
      let query_or_obj = { user_id: user.id, expert, question_id: parseInt(Object.keys(element)[0]), restaurant_id: parseInt(restaurant_id) }
      if (isThereAnswer) {
        let targetObj = {}
        if (isExpectation) {
          targetObj['answer_expectation'] = element[Object.keys(element)[0]]
        } else {
          targetObj['answer_perception'] = element[Object.keys(element)[0]]
        }
        await Answer.update(targetObj, {
          where: query_or_obj
        });
      } else {
        if (isExpectation) {
          query_or_obj['answer_expectation'] = element[Object.keys(element)[0]]
        } else {
          query_or_obj['answer_perception'] = element[Object.keys(element)[0]]
        }
        await Answer.create(query_or_obj);
      }
    }

    let user_obj = { user_id: user.id, restaurant_id, is_expectation: isExpectation }

    const _approval = await Approval.create(user_obj);

    if (_approval) {
      res.status(201).json({ 'message': 'your answers were added', 'status': 201 });
    } else {
      res.status(500).json({ error: 'Internal Server Error' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
}
export const getAnswersForApproval = async (req, res) => {

  try {
    let { isExpectation, user_id, restaurant_id } = req.query;
    isExpectation = JSON.parse(isExpectation)
    let _where = 'where '
    if (isExpectation) {
      _where += `answer_expectation IS NOT NULL AND`
    } else {
      _where += `answer_perception  IS NOT NULL AND`
    }
    _where += ` user_id=${user_id} AND restaurant_id=${restaurant_id}`
    const results = await db.db.query(`
        SELECT *,
          q.question as question 
          FROM public.answer
          INNER JOIN question as q ON public.answer.question_id = q.id 
          ${_where} 
        `, {

      type: db.QueryTypes.SELECT
    });

    if (results) {
      res.status(201).json(results);
    } else {
      res.status(201).json({ 'message': false, 'status': 201 });
    }
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
}
export const didUserAnswer = async (req, res) => {

  try {
    const { id } = req.params;
    let { isExpectation } = req.query;
    isExpectation = JSON.parse(isExpectation)
    const user = req.user
    const answer = await isExpectationOrPerceptionQuery(id, isExpectation, user)
    if (answer) {
      res.status(201).json({ 'message': true, 'status': 201 });
    } else {
      res.status(201).json({ 'message': false, 'status': 201 });
    }
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
}

const isExpectationOrPerceptionQuery = async (id, isExpectation, user) => {

  let user_query = { where: { user_id: user.id, restaurant_id: parseInt(id) } }
  if (isExpectation) {
    user_query['where']['answer_expectation'] = {
      [Op.not]: null, // Like: sellDate IS NOT NULL
    }
  } else {
    user_query['where']['answer_perception'] = {
      [Op.not]: null, // Like: sellDate IS NOT NULL
    }
  }
  return await Answer.findOne(user_query);
}