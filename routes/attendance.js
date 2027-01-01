import express from "express";
import db from "../database/db.js";
import auth_middleware from "../middleware/auth.js";

const router = express.Router();

router.use(auth_middleware);

// dohvacanje prisutnih clanova na treningu
router.get("/:training_id", async function (req, res) {
  const club_id = req.club_id;
  const training_id = Number(req.params.training_id);

  if (!Number.isInteger(training_id) || training_id < 1) {
    return res.status(400).json({ message: "Neispravan ID treninga!" });
  }

  try {
    const [results] = await db.execute(
      `SELECT * FROM trainings WHERE id = ? AND club_id = ?`,
      [training_id, club_id],
    );

    if (results.length === 0) {
      return res
        .status(404)
        .json({ message: "Trening ne postoji ili ne pripada klubu!" });
    }

    const [training_members] = await db.execute(
      `SELECT attendance.id,
        attendance.training_id,
        attendance.member_id,
        members.first_name,
        members.last_name,
        trainings.training_date
        FROM attendance
        INNER JOIN members ON attendance.member_id = members.id
        INNER JOIN trainings ON attendance.training_id = trainings.id
        WHERE trainings.id = ?
        AND trainings.club_id = ?
        AND members.club_id = ?`,
      [training_id, club_id, club_id],
    );

    return res.status(200).json(training_members);
  } catch (error) {
    console.log(error.message);

    return res.status(500).json({
      message: "Greska prilikom dohvacanja prisutnih clanova na treningu!",
    });
  }
});

// dohvacanje povijesti dolazaka pojedinog clana
router.get("/member/:member_id", async function (req, res) {
  const club_id = req.club_id;
  const member_id = Number(req.params.member_id);

  if (!Number.isInteger(member_id) || member_id < 1) {
    return res.status(400).json({ message: "Neispravan ID clana!" });
  }
  try {
    const [results] = await db.execute(
      `SELECT id FROM members WHERE id = ? AND club_id = ?`,
      [member_id, club_id],
    );

    if (results.length === 0) {
      return res.status(404).json({ message: "Clan ne postoji!" });
    }

    const [member_attendance] = await db.execute(
      `SELECT attendance.id, 
        attendance.member_id, 
        members.first_name, 
        members.last_name, 
        attendance.training_id, 
        trainings.training_date
        FROM attendance 
        INNER JOIN members ON attendance.member_id = members.id
        INNER JOIN trainings ON attendance.training_id = trainings.id
        WHERE members.id = ? AND members.club_id = ? AND trainings.club_id = ?
        ORDER BY trainings.training_date DESC;`,
      [member_id, club_id, club_id],
    );

    return res.status(200).json(member_attendance);
  } catch (error) {
    console.log(error.message);

    return res.status(500).json({
      message: "Greska prilikom dohvacanja povijesti dolazaka pojedinog clana!",
    });
  }
});

// evidentiranje prisutnosti
router.post("/", async function (req, res) {
  const club_id = req.club_id;
  const { training_id, member_id } = req.body || {};

  if (!Number.isInteger(training_id) || training_id < 1) {
    return res.status(400).json({ message: "Neispravan ID treninga!" });
  }

  if (!Number.isInteger(member_id) || member_id < 1) {
    return res.status(400).json({ message: "Neispravan ID clana!" });
  }

  try {
    const [results] = await db.execute(
      `SELECT * FROM trainings WHERE id = ? AND club_id = ?`,
      [training_id, club_id],
    );

    if (results.length === 0) {
      return res.status(404).json({ message: "Trening ne postoji!" });
    }

    const [members] = await db.execute(
      `SELECT id FROM members WHERE id = ? AND club_id = ? AND is_active = TRUE AND deleted_at IS NULL`,
      [member_id, club_id],
    );

    if (members.length === 0) {
      return res.status(404).json({ message: "Aktivan clan ne postoji!" });
    }

    const [attendance] = await db.execute(
      `SELECT * FROM attendance WHERE training_id = ? AND member_id = ?`,
      [training_id, member_id],
    );

    if (attendance.length > 0) {
      return res
        .status(409)
        .json({ message: "Clan je vec evidentiran na ovom treningu!" });
    }

    const [new_attendance] = await db.execute(
      `INSERT INTO attendance (training_id, member_id) VALUES(?, ?)`,
      [training_id, member_id],
    );

    return res.status(201).json({
      message: "Clan uspjesno evidentiran!",
      id: new_attendance.insertId,
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "Clan je vec evidentiran na ovom treningu!",
      });
    }

    console.log(error.message);

    return res
      .status(500)
      .json({ message: "Greska prilikom evidentiranja prisutnosti!" });
  }
});

// brisanje evidencije prisutnosti
router.delete("/:id", async function (req, res) {
  const club_id = req.club_id;
  const attendance_id = Number(req.params.id);

  if (!Number.isInteger(attendance_id) || attendance_id < 1) {
    return res.status(400).json({ message: "Neispravan ID!" });
  }

  try {
    const [results] = await db.execute(
      `DELETE attendance
        FROM attendance
        INNER JOIN trainings ON attendance.training_id = trainings.id
        WHERE attendance.id = ?
        AND trainings.club_id = ?;`,
      [attendance_id, club_id],
    );

    if (results.affectedRows === 0) {
      return res.status(404).json({
        message: "Zapis ne postoji ili ne pripada klubu!",
      });
    }

    return res.status(200).json({ message: "Zapis uspjesno obrisan!" });
  } catch (error) {
    console.log(error.message);

    return res.status(500).json({ message: "Greska prilikom brisanja!" });
  }
});

export default router;
