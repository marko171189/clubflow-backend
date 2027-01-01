import express from "express";
import db from "../database/db.js";
import auth_middleware from "../middleware/auth.js";

const router = express.Router();

router.use(auth_middleware);

// dohvacanje svih clanova prijavljenog kluba
router.get("/", async function (req, res) {
  try {
    const [rows] = await db.execute(
      "SELECT * FROM members WHERE club_id = ? AND deleted_at IS NULL ORDER BY members.id DESC",
      [req.club_id],
    );

    return res.status(200).json(rows);
  } catch (error) {
    console.log(error.message);

    return res.status(500).json({
      message: "Greska prilikom dohvacanja clanova!",
    });
  }
});

// dodavanje novog clana
router.post("/", async function (req, res) {
  const podaci = req.body || {};

  const potrebni_kljucevi = [
    "first_name",
    "last_name",
    "date_of_birth",
    "join_date",
  ];

  const kljucevi = Object.keys(podaci);

  for (const kljuc of potrebni_kljucevi) {
    if (!kljucevi.includes(kljuc)) {
      return res
        .status(400)
        .json({ message: "Potrebno je unijeti sve podatke!" });
    }
    if (typeof podaci[kljuc] !== "string" || !podaci[kljuc].trim()) {
      return res.status(400).json({
        message: "Neispravna ili prazna polja!",
      });
    }
  }

  const {
    first_name,
    last_name,
    date_of_birth,
    join_date,
    email = null,
    phone = null,
    address = null,
    notes = null,
  } = podaci;

  if (first_name.length > 50) {
    return res.status(400).json({
      message: "Ime ne smije imati vise od 50 znakova!",
    });
  }

  if (last_name.length > 50) {
    return res.status(400).json({
      message: "Prezime ne smije imati vise od 50 znakova!",
    });
  }

  const email_regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (
    email !== null &&
    (typeof email !== "string" ||
      email.length > 100 ||
      !email_regex.test(email))
  ) {
    return res.status(400).json({
      message: "Neispravna e-mail adresa!",
    });
  }

  if (phone !== null && (typeof phone !== "string" || phone.length > 30)) {
    return res.status(400).json({ message: "Neispravan broj telefona!" });
  }

  if (
    address !== null &&
    (typeof address !== "string" || address.length > 150)
  ) {
    return res.status(400).json({ message: "Neispravna adresa!" });
  }

  if (notes !== null && typeof notes !== "string") {
    return res.status(400).json({ message: "Neispravan unos napomene!" });
  }

  const date_regex = /^\d{4}-\d{2}-\d{2}$/;

  if (!date_regex.test(date_of_birth) || !date_regex.test(join_date)) {
    return res.status(400).json({
      message: "Datumi moraju biti u formatu YYYY-MM-DD!",
    });
  }

  const datum_rodenja = new Date(date_of_birth);
  const datum_upisa = new Date(join_date);

  if (
    isNaN(datum_rodenja.getTime()) ||
    isNaN(datum_upisa.getTime()) ||
    datum_rodenja.toISOString().slice(0, 10) !== date_of_birth ||
    datum_upisa.toISOString().slice(0, 10) !== join_date
  ) {
    return res.status(400).json({
      message: "Uneseni datumi nisu ispravni!",
    });
  }

  if (datum_upisa < datum_rodenja) {
    return res.status(400).json({
      message: "Datum upisa ne moze biti prije datuma rodenja!",
    });
  }

  try {
    const [results] = await db.execute(
      "INSERT INTO members (club_id, first_name, last_name, date_of_birth, join_date, email, phone, address, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [
        req.club_id,
        first_name,
        last_name,
        date_of_birth,
        join_date,
        email,
        phone,
        address,
        notes,
      ],
    );
    return res
      .status(201)
      .json({ message: "Novi clan je uspjesno dodan!", id: results.insertId });
  } catch (error) {
    console.log(error.message);

    return res
      .status(500)
      .json({ message: "Greska prilikom dodavanja novog clana!" });
  }
});

// dohvacanje clana po ID-u
router.get("/:id", async function (req, res) {
  const id = Number(req.params.id);
  const club_id = req.club_id;

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Neispravan ID clana!" });
  }

  try {
    const [rows] = await db.execute(
      "SELECT * FROM members WHERE id = ? AND club_id = ? AND deleted_at IS NULL",
      [id, club_id],
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Clan ne postoji!" });
    }

    return res.status(200).json(rows[0]);
  } catch (error) {
    console.log(error.message);

    return res
      .status(500)
      .json({ message: "Greska prilikom dohvacanja clana!" });
  }
});

// azuriranje podataka clana
router.put("/:id", async function (req, res) {
  const id = Number(req.params.id);
  const club_id = req.club_id;

  const podaci = req.body || {};

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Neispravan ID clana!" });
  }

  const potrebni_kljucevi = [
    "first_name",
    "last_name",
    "date_of_birth",
    "join_date",
  ];

  const kljucevi = Object.keys(podaci);

  for (const kljuc of potrebni_kljucevi) {
    if (!kljucevi.includes(kljuc)) {
      return res
        .status(400)
        .json({ message: "Potrebno je unijeti sve podatke!" });
    }
    if (typeof podaci[kljuc] !== "string" || !podaci[kljuc].trim()) {
      return res.status(400).json({
        message: "Neispravna ili prazna polja!",
      });
    }
  }

  const {
    first_name,
    last_name,
    date_of_birth,
    join_date,
    email = null,
    phone = null,
    address = null,
    notes = null,
  } = podaci;

  if (first_name.length > 50) {
    return res.status(400).json({
      message: "Ime ne smije imati vise od 50 znakova!",
    });
  }

  if (last_name.length > 50) {
    return res.status(400).json({
      message: "Prezime ne smije imati vise od 50 znakova!",
    });
  }

  const email_regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (
    email !== null &&
    (typeof email !== "string" ||
      email.length > 100 ||
      !email_regex.test(email))
  ) {
    return res.status(400).json({
      message: "Neispravna e-mail adresa!",
    });
  }

  if (phone !== null && (typeof phone !== "string" || phone.length > 30)) {
    return res.status(400).json({ message: "Neispravan broj telefona!" });
  }

  if (
    address !== null &&
    (typeof address !== "string" || address.length > 150)
  ) {
    return res.status(400).json({ message: "Neispravna adresa!" });
  }

  if (notes !== null && typeof notes !== "string") {
    return res.status(400).json({ message: "Neispravan unos napomene!" });
  }

  const date_regex = /^\d{4}-\d{2}-\d{2}$/;

  if (!date_regex.test(date_of_birth) || !date_regex.test(join_date)) {
    return res.status(400).json({
      message: "Datumi moraju biti u formatu YYYY-MM-DD!",
    });
  }

  const datum_rodenja = new Date(date_of_birth);
  const datum_upisa = new Date(join_date);

  if (
    isNaN(datum_rodenja.getTime()) ||
    isNaN(datum_upisa.getTime()) ||
    datum_rodenja.toISOString().slice(0, 10) !== date_of_birth ||
    datum_upisa.toISOString().slice(0, 10) !== join_date
  ) {
    return res.status(400).json({
      message: "Uneseni datumi nisu ispravni!",
    });
  }

  if (datum_upisa < datum_rodenja) {
    return res.status(400).json({
      message: "Datum upisa ne moze biti prije datuma rodenja!",
    });
  }

  try {
    const [results] = await db.execute(
      "UPDATE members SET first_name = ?, last_name = ?, date_of_birth = ?, join_date = ?, email = ?, phone = ?, address = ?, notes = ? WHERE id = ? AND club_id = ? AND deleted_at IS NULL",
      [
        first_name,
        last_name,
        date_of_birth,
        join_date,
        email,
        phone,
        address,
        notes,
        id,
        club_id,
      ],
    );

    if (results.affectedRows === 0) {
      return res.status(404).json({
        message: "Clan ne postoji!",
      });
    }

    return res.status(200).json({
      message: "Podaci clana uspjesno azurirani!",
    });
  } catch (error) {
    console.log(error.message);

    return res.status(500).json({
      message: "Greska prilikom azuriranja podataka clana!",
    });
  }
});

// aktivacija i deaktivacija clana
router.patch("/:id/status", async function (req, res) {
  const id = Number(req.params.id);
  const club_id = req.club_id;
  const { is_active } = req.body || {};

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Neispravan ID clana!" });
  }

  if (typeof is_active !== "boolean") {
    return res.status(400).json({
      message: "Status clana mora biti true ili false!",
    });
  }

  try {
    const [results] = await db.execute(
      "UPDATE members SET is_active = ? WHERE id = ? AND club_id = ? AND deleted_at IS NULL",
      [is_active, id, club_id],
    );

    if (results.affectedRows === 0) {
      return res.status(404).json({
        message: "Clan ne postoji!",
      });
    }

    return res.status(200).json({
      message: "Status clana uspjesno azuriran!",
    });
  } catch (error) {
    console.log(error.message);

    return res.status(500).json({
      message: "Greska prilikom azuriranja statusa clana!",
    });
  }
});

// logicko brisanja clana
router.delete("/:id", async function (req, res) {
  const id = Number(req.params.id);
  const club_id = req.club_id;

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Neispravan ID clana!" });
  }

  try {
    const [results] = await db.execute(
      "UPDATE members SET is_active = 0, deleted_at = NOW() WHERE id = ? AND club_id = ? AND deleted_at IS NULL",
      [id, club_id],
    );

    if (results.affectedRows === 0) {
      return res.status(404).json({
        message: "Clan ne postoji!",
      });
    }

    return res.status(200).json({
      message: "Clan uspjesno obrisan!",
    });
  } catch (error) {
    console.log(error.message);

    return res.status(500).json({
      message: "Greska prilikom brisanja clana!",
    });
  }
});

export default router;
