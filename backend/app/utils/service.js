import jwt from "jsonwebtoken";
function createToken(req,res,user) {
  const accessToken = jwt.sign({ user },  "!_^secret.casl.authorization?!");

  return { accessToken };
}
function verifyToken(token) {
  const verifiedToken = jwt.verify(token,  "!_^secret.casl.authorization?!");

  return verifiedToken;
}
export default {createToken,verifyToken} ;
