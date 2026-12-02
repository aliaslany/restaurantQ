
import db  from "../models/index.js";
const QuestionType =  db.QuestionType

export const getQuestionType = async (req, res) => {
  try {
    const questionType = await QuestionType.findAll();

    const parents = await db.db.query(`
      SELECT id, name, visibility, parent_id,description
        FROM public."questionType"
        WHERE id in (SELECT parent_id as id
                  FROM public."questionType"
                    WHERE parent_id IS NOT NULL
                    GROUP BY
                      parent_id);
      `, {type: db.QueryTypes.SELECT});

    let finalResult = []
    for (let i = 0; i < parents.length; i++) {
      const element = parents[i];
      finalResult.push({...element,'children':[]})
    }
    for (let i = 0; i < questionType.length; i++) {
      const element = questionType[i];
      let hasParent = false
      if (element.parent_id) {
        hasParent = true
        for (let j = 0; j < finalResult.length; j++) {
          const FResult = finalResult[j];
          if(FResult.id==element.parent_id){
            FResult.children.push({...element.dataValues})
          }
        }
      }
      if(hasParent == false && !parents.map(item=>item.id).includes(element.id)){
        finalResult.push({...element.dataValues})
      }
    }
    res.json(finalResult);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};