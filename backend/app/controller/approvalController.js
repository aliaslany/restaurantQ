import db from "../models/index.js";
const Approval = db.ApprovalModel
const Answer = db.Answer

export const getApprovals = async (req, res) => {
  try {


    const results = await db.db.query(`
       SELECT public.approval.id,
        public.approval.is_expectation, 
        public.approval.is_approved ,
        r.name as restaurantName, u.fullname as userName, r.id as restaurant_id , u.id as user_id
        FROM public.approval
              INNER JOIN public."Users" as u ON public.approval.user_id = u.id
              INNER JOIN restaurant as r ON public.approval.restaurant_id = r.id
        `, {

      type: db.QueryTypes.SELECT
    });
    res.json(results);
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error', status: 500 });
  }
};

export const updateApproval = async (req, res) => {
  try {

    const { is_approved } = req.body;
    const id = req.params.id
    const approval = await Approval.findOne({ where: { id } })
    if (approval.is_expectation) {
      await Answer.update({ is_answer_expectation_approved: is_approved }, { where: { user_id: approval.user_id, restaurant_id: approval.restaurant_id } })
    } else {
      await Answer.update({ is_answer_perception_approved: is_approved }, { where: { user_id: approval.user_id, restaurant_id: approval.restaurant_id } })
    }
    await Approval.update({ is_approved }, {
      where: {
        id: req.params.id,
      }
    });
    res.json({ message: "درخواست با موفقیت ویرایش شد" , status:201})
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

