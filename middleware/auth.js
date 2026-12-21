import jwt from "jsonwebtoken";

function auth_middleware(req, res, next) {
  const auth_header = req.headers.authorization;

  if (!auth_header) {
    return res.status(401).json({
      message: "Pristup odbijen! Token nije dostavljen!",
    });
  }

  const dijelovi = auth_header.split(" ");

  if (dijelovi.length !== 2 || dijelovi[0] !== "Bearer" || !dijelovi[1]) {
    return res.status(401).json({
      message: "Neispravan format autorizacijskog zaglavlja!",
    });
  }
  const token = dijelovi[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.club_id = decoded.club_id;

    next();
  } catch (error) {
    return res.status(401).json({
      message: "Neispravan ili istekao token!",
    });
  }
}

export default auth_middleware;
