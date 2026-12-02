
import db from "../models/index.js";
const Restaurant = db.Restaurant;

function queryGenerator(avarage_type) {
  let list_ands = ""
  for (let i = 0; i < avarage_type.length; i++) {
    const element = avarage_type[i];
    list_ands += `(type_id=${element.type_id} and avarage >=${element.avarage})`;
    if (i != avarage_type.length - 1) {
      list_ands += " or"
    }
  }
  return list_ands;
}
export const getSearchResult = async (req, res) => {
  try {
    //console.log(Restaurant);
    const avarage_type = req.query.avarage_type;
    let distancesQuery = '';
    if (req.query.distances) {

      const distances = JSON.parse(req.query.distances);
      for (let distance = 0; distance < distances.distances.length; distance++) {
        const element = distances.distances[distance];
        distancesQuery += `
        UNION 
        SELECT ${element.restaurant_id} AS restaurant_id , ${distances.id} AS type_id ,  ${element.scaled} AS avarage`

      }

      distancesQuery = `(SELECT restaurant_id, type_id, avarage
      FROM public."calculatedResult"
      ${distancesQuery}) AS subquery `
      console.log(distancesQuery)
    }
    let categoryQuery = ''
    let categoryJoin = ''
    let category_id = req.query.category_id
    if (category_id) {
      categoryQuery = `category_id = ${category_id} AND (`
      categoryJoin = `
        INNER JOIN 
            public.restaurant AS res 
        ON 
            public."calculatedResult".restaurant_id = res.id
            AND res.category_id = ${category_id}`
    }

    // console.log(calculatedResult.associations)
    let ourNewList = []
    if (avarage_type || categoryQuery || distancesQuery) {
      ourNewList = await db.db.query(
        ` SELECT  restaurant_id,
              MAX(type_id) AS max_type_id,
              AVG(avarage) AS avg_avarage `
        + (category_id ? ', res.category_id AS category_id ' : '')
        + ' FROM ' + (distancesQuery || 'public."calculatedResult" ')
        + categoryJoin
        + (categoryQuery || avarage_type ? ' where ' : '')
        + categoryQuery
        + (avarage_type ? queryGenerator(JSON.parse(avarage_type)) : '')
        + (category_id ? ') GROUP BY public."calculatedResult".restaurant_id, res.category_id;' : 'GROUP BY restaurant_id'))
      console.log(ourNewList);
      res.json(ourNewList[0]);

    } else {
      res.json(ourNewList);
    }
    // const calculatedResult = await CalculatedResult.findAll({


    //   attributes: [  'restaurant_id' ],
    //    where: {
    //       [Op.or]:  queryGenerator(JSON.parse(avarage_type))
    //     } 
    // })
    //.then(results => {
  } catch (error) {
    console.error('Error fetching data:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const calculatingResult = async (req, res) => {

  try {
    const results = await db.db.query(`
            SELECT
                ROUND(AVG(average_answer), 1) AS average_answer,
                restaurant_id,
                type_id
            FROM
                (
                    -- First part: Expert = true
                    SELECT 
                        ROUND(AVG(answer.answer_perception - answer.answer_expectation), 1) AS average_answer,
                        answer.restaurant_id,
                        qu_1.type_id,
                        answer.expert
                    FROM 
                        answer
                    INNER JOIN 
                        question AS qu_1 
                    ON 
                        answer.question_id = qu_1.id
                    WHERE 
                        answer.answer_expectation IS NOT NULL 
                        AND answer.answer_perception IS NOT NULL
                        AND answer.is_answer_expectation_approved = true
                        AND answer.is_answer_perception_approved = true
                        AND answer.expert = true
                    GROUP BY 
                        answer.restaurant_id,
                        qu_1.type_id,
                        answer.expert

                    UNION ALL

                    -- Second part: Expert = false
                    SELECT 
                        ROUND(AVG(answer.answer_perception - answer.answer_expectation), 1) AS average_answer,
                        answer.restaurant_id,
                        qu_1.type_id,
                        answer.expert
                    FROM 
                        answer
                    INNER JOIN 
                        question AS qu_1 
                    ON 
                        answer.question_id = qu_1.id
                    WHERE 
                        answer.answer_expectation IS NOT NULL 
                        AND answer.answer_perception IS NOT NULL
                        AND answer.is_answer_expectation_approved = true
                        AND answer.is_answer_perception_approved = true
                        AND answer.expert = false
                    GROUP BY 
                        answer.restaurant_id,
                        qu_1.type_id,
                        answer.expert
                ) AS combined_results
            GROUP BY
                restaurant_id,
                type_id;
`,

      { type: db.QueryTypes.SELECT });

    if (results.length) {

      const CalculatedResult = db.CalculatedResult
      for (let id = 0; id < results.length; id++) {
        const element = results[id];
        let isExisted = await CalculatedResult.findOne({ where: { restaurant_id: element.restaurant_id, type_id: element.type_id } });
        if (!isExisted) {
          await CalculatedResult.create({
            restaurant_id: element.restaurant_id,
            type_id: element.type_id,
            avarage: element.average_answer
          });
        }
      }
    } else {
      return res.json({ message: ' به سوالات هیچ یک از رستوران ها به طور کامل جواب داده نشده یا درخواست کارشناس تایید نشده', status: 201 });
    }


    const finalCalculation = await db.db.query(`
      SELECT round((AVG(avarage))::numeric, 1) AS avarage,
          restaurant_id,
          (SELECT id FROM "questionType" WHERE name='امتیاز نهایی') as type_id
          FROM public."calculatedResult"
          GROUP BY
              restaurant_id;
      `)

    if (finalCalculation.length) {
      const CalculatedResult = db.CalculatedResult
      for (let id = 0; id < finalCalculation[0].length; id++) {
        const element = finalCalculation[0][id];
        let isExisted = await CalculatedResult.findOne({ where: { restaurant_id: element.restaurant_id, type_id: element.type_id } });
        if (!isExisted) {
          await CalculatedResult.create({
            restaurant_id: element.restaurant_id,
            type_id: element.type_id,
            avarage: element.avarage
          });
        }
      }
    }
    res.json({ message: 'پاسخ ها محاسبه شدند', status: 201 });
  } catch (error) {
    console.error('Error fetching data:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
}