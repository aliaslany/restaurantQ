import { Sequelize } from "sequelize";
import { config as dotenvConfig } from 'dotenv';

dotenvConfig();


// const db = new Sequelize(process.env.DB_CONNECTION);
const db = new Sequelize('restaurant', 'postgres', '123', {
  dialect: 'postgres',
  dialectOptions: {
    // Your pg options here
  },
});

export default db;

/*  (
     async() =>{
     await db.sync();
   }
 )();  */