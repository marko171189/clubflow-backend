import express from "express";

import db from "../database/db.js";
import auth_middleware from "../middleware/auth.js";

const router = express.Router();

router.use(auth_middleware);

// azuriranje postavki kluba
router.put("/", async function (req, res) {
  const club_id = req.club_id;
  const { name, sport, address, phone, email, default_fee } = req.body || {};

  if (typeof name !== "string" || !name.trim() || name.length > 100) {
    return res.status(400).json({ message: "Neispravan naziv kluba!" });
  }

  if (typeof sport !== "string" || !sport.trim() || sport.length > 100) {
    return res.status(400).json({ message: "Neispravan naziv sporta!" });
  }

  if (typeof address !== "string" || !address.trim() || address.length > 150) {
    return res.status(400).json({ message: "Neispravna adresa!" });
  }

  if (typeof phone !== "string" || !phone.trim() || phone.length > 30) {
    return res.status(400).json({ message: "Neispravan broj telefona!" });
  }

  const email_regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (
    typeof email !== "string" ||
    !email.trim() ||
    email.length > 100 ||
    !email_regex.test(email)
  ) {
    return res.status(400).json({ message: "Neispravna e-mail adresa!" });
  }

  if (
    !Number.isFinite(default_fee) ||
    default_fee < 0 ||
    default_fee > 999999.99 ||
    Math.round(default_fee * 100) / 100 !== default_fee
  ) {
    return res
      .status(400)
      .json({ message: "Neispravan iznos zadane clanarine!" });
  }

  try {
    const [results] = await db.execute(
      `SELECT id FROM clubs WHERE clubs.email = ? AND clubs.id != ?`,
      [email, club_id],
    );

    if (results.length > 0) {
      return res
        .status(409)
        .json({ message: "e-mail adresa je vec u upotrebi!" });
    }

    const [updated_club] = await db.execute(
      `UPDATE clubs SET clubs.name = ?, clubs.sport = ?,
        clubs.address = ?, clubs.phone = ?, clubs.email = ?, clubs.default_fee = ? WHERE clubs.id = ?`,
      [name, sport, address, phone, email, default_fee, club_id],
    );

    if (updated_club.affectedRows === 0) {
      return res.status(404).json({ message: "Klub ne postoji!" });
    }

    return res
      .status(200)
      .json({ message: "Postavke kluba uspjesno azurirane!" });
  } catch (error) {
    console.log(error.message);

    return res
      .status(500)
      .json({ message: "Greska prilikom azuriranja postavki kluba!" });
  }
});

export default router;
