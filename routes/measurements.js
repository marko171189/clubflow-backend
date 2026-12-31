import express from "express";
import db from "../database/db.js";
import auth_middleware from "../middleware/auth.js";

const router = express.Router();

router.use(auth_middleware);

// dohvacanje mjerenja pojedinog clana
router.get("/member/:member_id", async function (req, res) {
  const club_id = req.club_id;
  const member_id = Number(req.params.member_id);

  if (!Number.isInteger(member_id) || member_id < 1) {
    return res.status(400).json({ message: "Neispravan unos ID clana!" });
  }

  try {
    const [results] = await db.execute(
      `SELECT id FROM members WHERE id = ? AND club_id = ?`,
      [member_id, club_id],
    );

    if (results.length === 0) {
      return res.status(404).json({ message: "Clan ne postoji!" });
    }

    const [member_measurements] = await db.execute(
      `SELECT measurements.id,
        measurements.member_id,
        members.first_name,
        members.last_name,
        measurements.measurement_date,
        measurements.height,
        measurements.weight
        FROM members
        INNER JOIN measurements ON members.id = measurements.member_id
        WHERE measurements.member_id = ? AND members.club_id = ?
        ORDER BY measurements.measurement_date DESC;`,
      [member_id, club_id],
    );

    return res.status(200).json(member_measurements);
  } catch (error) {
    console.log(error.message);

    return res.status(500).json({
      message: "Greska prilikom dohvacanja mjerenja pojedinog clana!",
    });
  }
});

// dodavanje novog mjerenja
router.post("/", async function (req, res) {
  const club_id = req.club_id;
  const { member_id, measurement_date, height, weight } = req.body || {};

  if (!Number.isInteger(member_id) || member_id < 1) {
    return res.status(400).json({ message: "Neispravan unos ID clana!" });
  }

  if (typeof measurement_date !== "string" || !measurement_date.trim()) {
    return res.status(400).json({ message: "Neispravan datum mjerenja!" });
  }

  const date_regex = /^\d{4}-\d{2}-\d{2}$/;

  if (!date_regex.test(measurement_date)) {
    return res.status(400).json({
      message: "Datum mora biti u formatu YYYY-MM-DD!",
    });
  }

  const date = new Date(measurement_date);

  if (
    isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== measurement_date
  ) {
    return res.status(400).json({
      message: "Neispravan datum mjerenja!",
    });
  }

  if (!Number.isFinite(height) || height < 120 || height > 250) {
    return res
      .status(400)
      .json({ message: "Visina mora biti izmedu 120 i 250 cm!" });
  }

  if (!Number.isFinite(weight) || weight < 25 || weight > 250) {
    return res
      .status(400)
      .json({ message: "Tjelesna masa mora biti izmedu 25 i 250 kg!" });
  }

  try {
    const [results] = await db.execute(
      `SELECT id FROM members WHERE id = ? AND club_id = ? AND is_active = TRUE AND deleted_at IS NULL`,
      [member_id, club_id],
    );

    if (results.length === 0) {
      return res.status(404).json({ message: "Aktivan clan ne postoji!" });
    }

    const [new_measurement] = await db.execute(
      `INSERT INTO measurements (member_id, measurement_date, height, weight)
        VALUES(?, ?, ?, ?)`,
      [member_id, measurement_date, height, weight],
    );

    return res.status(201).json({
      message: "Mjerenje uspjesno evidentirano!",
      id: new_measurement.insertId,
    });
  } catch (error) {
    console.log(error.message);

    return res
      .status(500)
      .json({ message: "Dogodila se greska prilikom dodavanja mjerenja!" });
  }
});

// azuriranje postojeceg mjerenja
router.put("/:id", async function (req, res) {
  const club_id = req.club_id;
  const measurement_id = Number(req.params.id);

  const { measurement_date, height, weight } = req.body || {};

  if (!Number.isInteger(measurement_id) || measurement_id < 1) {
    return res.status(400).json({ message: "Neispravan unos ID mjerenja!" });
  }

  if (typeof measurement_date !== "string" || !measurement_date.trim()) {
    return res.status(400).json({ message: "Neispravan datum mjerenja!" });
  }

  const date_regex = /^\d{4}-\d{2}-\d{2}$/;

  if (!date_regex.test(measurement_date)) {
    return res.status(400).json({
      message: "Datum mora biti u formatu YYYY-MM-DD!",
    });
  }

  const date = new Date(measurement_date);

  if (
    isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== measurement_date
  ) {
    return res.status(400).json({
      message: "Neispravan datum mjerenja!",
    });
  }

  if (!Number.isFinite(height) || height < 120 || height > 250) {
    return res
      .status(400)
      .json({ message: "Visina mora biti izmedu 120 i 250 cm!" });
  }

  if (!Number.isFinite(weight) || weight < 25 || weight > 250) {
    return res
      .status(400)
      .json({ message: "Tjelesna masa mora biti izmedu 25 i 250 kg!" });
  }

  try {
    const [results] = await db.execute(
      `UPDATE measurements
        INNER JOIN members ON measurements.member_id = members.id
        SET measurements.measurement_date = ?,
        measurements.height = ?,
        measurements.weight = ?
        WHERE measurements.id = ? AND members.club_id = ?;`,
      [measurement_date, height, weight, measurement_id, club_id],
    );

    if (results.affectedRows === 0) {
      return res
        .status(404)
        .json({ message: "Mjerenje ne postoji ili ne pripada klubu!" });
    }

    return res.status(200).json({ message: "Mjerenje uspjesno azurirano!" });
  } catch (error) {
    console.log(error.message);

    return res
      .status(500)
      .json({ message: "Greska prilikom azuriranja mjerenja!" });
  }
});

// brisanje mjerenja
router.delete("/:id", async function (req, res) {
  const club_id = req.club_id;
  const measurement_id = Number(req.params.id);

  if (!Number.isInteger(measurement_id) || measurement_id < 1) {
    return res.status(400).json({ message: "Neispravan unos ID mjerenja!" });
  }

  try {
    const [results] = await db.execute(
      `DELETE measurements FROM measurements
        INNER JOIN members ON measurements.member_id = members.id
        WHERE measurements.id = ? AND members.club_id = ?`,
      [measurement_id, club_id],
    );

    if (results.affectedRows === 0) {
      return res
        .status(404)
        .json({ message: "Mjerenje ne postoji ili ne pripada klubu!" });
    }

    return res.status(200).json({ message: "Mjerenje uspjesno obrisano!" });
  } catch (error) {
    console.log(error.message);

    return res
      .status(500)
      .json({ message: "Greska prilikom brisanja mjerenja!" });
  }
});

export default router;
