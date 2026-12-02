import path from "path";
import fs from "fs";
import db from "../models/index.js";
import { Op, where } from "sequelize";
import { fileTypeFromBuffer } from 'file-type';

const Restaurant = db.Restaurant
const CalculatedResult = db.CalculatedResult

export const getRestaurants = async (req, res) => {
  try {
    let where = ''
    if (req.user.isAdmin) {
      where = ''
    } else {
      where = ` WHERE 
          re.is_visible = true; `
    }

    const response = await db.db.query(`
      WITH calculatedOfTypeFinalScore AS (
        SELECT 
          re.id,
          ca.avarage,
          ca.type_id
        FROM 
          restaurant AS re
        INNER JOIN 
          public."calculatedResult" AS ca
          ON re.id = ca.restaurant_id
        WHERE 
          ca.type_id = 9
        GROUP BY 
          re.id, ca.avarage, ca.type_id )
      SELECT 
        re.*, 
        caFS.avarage
      FROM 
        public.restaurant AS re
      LEFT JOIN 
        calculatedOfTypeFinalScore AS caFS
        ON re.id = caFS.id
        ${where}

      `);
    



    res.json(response[0]);
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getRestaurantsWordSearch = async (req, res) => {
  try {
    const text = req.query.searchInput;
    const response = await Restaurant.findAll({
      where: {
        [Op.or]: [
          { name: { [Op.like]: `%${text}%` } },
          { phone: { [Op.like]: `%${text}%` } },
          { facebook: { [Op.like]: `%${text}%` } },
          { instagram: { [Op.like]: `%${text}%` } },
          { whatsapp: { [Op.like]: `%${text}%` } },
          { email: { [Op.like]: `%${text}%` } },
          { web: { [Op.like]: `%${text}%` } },
          { city: { [Op.like]: `%${text}%` } },
          { district: { [Op.like]: `%${text}%` } },
          { street: { [Op.like]: `%${text}%` } },
          { avenue: { [Op.like]: `%${text}%` } },
          { postal_code: { [Op.like]: `%${text}%` } },
          { working_days: { [Op.like]: `%${text}%` } }
        ]
      }
    });
    res.json(response);
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
};



export const getRestaurant = async (req, res) => {
  try {
    const response = await Restaurant.findOne({
      where: {
        id: req.params.id
      }
    });
    res.json(response)
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
}
export const getRestaurantByCategory = async (req, res) => {
  try {
    const response = await Restaurant.findAll({
      where: {
        category_id: req.params.id
      }
    });
    res.json(response)
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
}


export const saveRestaurant = async (req, res) => {
  let image = req.files.image;

  if (image == null) {
    return res.json({ msg: "عکسی انتخاب نکردید" })
  }

  const name = req.body.title;
  const {
    latitude, longitude, deliver,
    takeaway, serving, phone,
    facebook, instagram, whatsapp,
    email, web, city, district,
    street, avenue, postal_code,
    opening_time, closing_time,
    working_days, category_id } = req.body;

  let dateNow = Math.round(Date.now());

  const fileName = `${dateNow}`;
  const buffer = Buffer.from(image.data);
  const fileType = await fileTypeFromBuffer(buffer);
  let filePath = ''

  if (fileType.ext) {
    filePath = `./public/images/${fileName}.${fileType.ext}`
    fs.createWriteStream(filePath).write(buffer);
  } else {
    console.log('File type could not be reliably determined! The binary data may be malformed! No file saved!')
    return res.json({ msg: "عکسی انتخاب نکردید" })
  }

  var fileSizeInBytes = image.size;
  var fileSizeInMegabytes = fileSizeInBytes / (1024 * 1024);

  const url = `${req.protocol}://${req.get("host")}/images/${fileName}.${fileType.ext}`


  if (fileSizeInMegabytes > 5) return res.json({ msg: "حجم عکس نباید بیشتر از 5 مگابایت باشد." })
  try {
    await Restaurant.create({
      name: name, category_id: parseInt(category_id), image: fileName + '.' + fileType.ext, url: url,
      latitude: latitude, longitude: longitude,
      takeaway: takeaway, deliver: deliver,
      serving: serving, phone: phone,
      facebook: facebook, instagram: instagram,
      whatsapp: whatsapp, email: email,
      web: web, city: city, district: district,
      street: street, avenue: avenue,
      postal_code: postal_code, opening_time: opening_time,
      closing_time: closing_time, working_days: working_days,
      is_visible: false,
      created_by: parseInt(req.user.id)
    });

    res.json({ msg: "رستوران با موفقیت افزوده شد.", status: 201 })
  } catch (error) {
    console.log(error.message)
    res.status(500).json({ error: 'Internal Server Error' });
  }

}

export const updateRestaurant = async (req, res) => {
  let query = {}
  if (req.user.isAdmin) {
    query = {
      id: req.params.id,
    }
  } else {
    query = {
      id: req.params.id,
      created_by: req.user.id
    }
  }

  const restaurant = await Restaurant.findOne({
    where: query,
  });

  if (!restaurant) return res.json("رستورانی پیدا نشد");
  let restaurantObj = req.body
  restaurantObj.updated_by = parseInt(req.user.id)

  let fileName = "";
  if (req.files === null) {
    fileName = restaurant.image;
  } else {
    let image = req.files.image;
    if (image == null) {
      return res.json({ msg: "عکسی انتخاب نکردید" })
    }

    let dateNow = Math.round(Date.now());

    const fileName = `${dateNow}`;
    const buffer = Buffer.from(image.data);
    const fileType = await fileTypeFromBuffer(buffer);
    let filePath = ''

    if (fileType.ext) {
      filePath = `./public/images/${fileName}.${fileType.ext}`
      fs.createWriteStream(filePath).write(buffer);
    } else {
      console.log('File type could not be reliably determined! The binary data may be malformed! No file saved!')
      return res.json({ msg: "عکسی انتخاب نکردید" })
    }

    var fileSizeInBytes = image.size;
    var fileSizeInMegabytes = fileSizeInBytes / (1024 * 1024);

    const url = `${req.protocol}://${req.get("host")}/images/${fileName}.${fileType.ext}`
    restaurantObj.url = url

    if (fileSizeInMegabytes > 5) return res.json({ msg: "حجم عکس نباید بیشتر از 5 مگابایت باشد." })

  }

  try {
    await Restaurant.update(
      restaurantObj,
      {
        where: {
          id: parseInt(req.params.id),
        },
      }
    );
    res.json({ msg: "رستوران با موفقیت ویرایش شد" });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const deleteRestaurant = async (req, res) => {
  let query = {}
  const isAdmin = req.user.isAdmin
  if (isAdmin) {
    query = {
      id: req.params.id,
    }
  } else {
    query = {
      id: req.params.id,
      created_by: req.user.id
    }
  }
  const restaurant = await Restaurant.findOne({
    where: query,
  });

  if (!restaurant) return res.json({ msg: "رستورانی پیدا نشد" });

  try {
    if (isAdmin) {
      const filePath = `./public/images/${restaurant.image}`;
      fs.unlinkSync(filePath);
      await Restaurant.destroy({
        where: {
          id: req.params.id,
        },
      });
    } else {
      await Restaurant.update(
        { is_visible: false },
        {
          where: {
            id: req.params.id,
          },
        }
      );
    }

    res.json({ msg: "رستوران با موفقیت حذف شد." });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error' });
  }
};
