import express from "express";
import db from "../database/db.js";
import auth_middleware from "../middleware/auth.js";

const router = express.Router();

router.use(auth_middleware);

// dohvacanje svih treninga
router.get("/", async function (req, res) {
  const club_id = req.club_id;

  try {
    const [results] = await db.execute(
      `SELECT * FROM trainings WHERE club_id = ? ORDER BY training_date DESC`,
      [club_id],
    );
    return res.status(200).json(results);
  } catch (error) {
    console.log(error.message);

    return res
      .status(500)
      .json({ message: "Greska prilikom dohvacanja treninga!" });
  }
});

// kreiranje treninga
router.post("/", async function (req, res) {
  const club_id = req.club_id;
  const { training_date } = req.body || {};

  if (typeof training_date !== "string" || !training_date.trim()) {
    return res.status(400).json({ message: "Neispravan datum treninga!" });
  }

  const date_regex = /^\d{4}-\d{2}-\d{2}$/;

  if (!date_regex.test(training_date)) {
    return res
      .status(400)
      .json({ message: "Datum mora biti u formatu YYYY-MM-DD!" });
  }

  const datum_treninga = new Date(training_date);

  if (
    isNaN(datum_treninga.getTime()) ||
    datum_treninga.toISOString().slice(0, 10) !== training_date
  ) {
    return res.status(400).json({ message: "Neispravan datum treninga!" });
  }

  try {
    const [results] = await db.execute(
      `INSERT INTO trainings (club_id, training_date) VALUES(?, ?)`,
      [club_id, training_date],
    );

    return res
      .status(201)
      .json({ message: "Trening uspjesno kreiran!", id: results.insertId });
  } catch (error) {
    console.log(error.message);

    return res
      .status(500)
      .json({ message: "Greska prilikom kreiranja treninga!" });
  }
});

export default router;
