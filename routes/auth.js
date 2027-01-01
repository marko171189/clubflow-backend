import express from "express";
import db from "../database/db.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import auth_middleware from "../middleware/auth.js";

const router = express.Router();
// --------------------------------------------------------------------------
// registracija kluba
router.post("/register", async function (req, res) {
  const podaci = req.body || {};
  const potrebni_kljucevi = ["name", "username", "email", "password"];

  const kljucevi = Object.keys(podaci);

  if (kljucevi.length !== potrebni_kljucevi.length) {
    return res.status(400).json({ message: "Sva polja su obavezna!" });
  }

  for (let kljuc of potrebni_kljucevi) {
    if (!kljucevi.includes(kljuc)) {
      return res.status(400).json({ message: "Neispravni kljucevi!" });
    }

    if (typeof podaci[kljuc] !== "string" || !podaci[kljuc].trim()) {
      return res.status(400).json({ message: "Neispravna ili prazna polja!" });
    }
  }

  const { name, username, email, password } = podaci;

  if (name.length > 100) {
    return res.status(400).json({
      message: "Naziv kluba ne smije imati vise od 100 znakova!",
    });
  }

  if (username.length > 50) {
    return res.status(400).json({
      message: "Korisnicko ime ne smije imati vise od 50 znakova!",
    });
  }

  if (email.length > 100) {
    return res.status(400).json({
      message: "E-mail adresa ne smije imati vise od 100 znakova!",
    });
  }

  if (password.length < 8) {
    return res
      .status(400)
      .json({ message: "Lozinka mora imati najmanje 8 znakova!" });
  }

  // Bcrypt obrađuje najviše 72 bajta lozinke. Sve iznad toga može biti zanemareno
  if (Buffer.byteLength(password, "utf8") > 72) {
    return res.status(400).json({
      message: "Lozinka ne smije biti dulja od 72 bajta!",
    });
  }

  const email_regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!email_regex.test(email)) {
    return res.status(400).json({
      message: "Neispravan format email adrese!",
    });
  }

  try {
    const [rows] = await db.execute(
      "SELECT id FROM clubs WHERE username = ? OR email = ?",
      [username, email],
    );

    if (rows.length > 0) {
      return res
        .status(409)
        .json({ message: "Korisnicko ime ili email već postoje!" });
    }

    const password_hash = await bcrypt.hash(password, 10);

    await db.execute(
      "INSERT INTO clubs (name, username, email, password_hash) VALUES(?, ?, ?, ?)",
      [name, username, email, password_hash],
    );

    return res.status(201).json({ message: "Klub uspjesno registriran!" });
  } catch (error) {
    console.log(error.message);

    return res
      .status(500)
      .json({ message: "Greska prilikom registracije kluba!" });
  }
});
// --------------------------------------------------------------------------------------
// prijava kluba
router.post("/login", async function (req, res) {
  const podaci = req.body || {};
  const potrebni_kljucevi = ["username", "password"];

  const kljucevi = Object.keys(podaci);

  if (kljucevi.length !== potrebni_kljucevi.length) {
    return res.status(400).json({ message: "Sva polja su obavezna!" });
  }

  for (let kljuc of potrebni_kljucevi) {
    if (!kljucevi.includes(kljuc)) {
      return res.status(400).json({ message: "Neispravni kljucevi!" });
    }

    if (typeof podaci[kljuc] !== "string" || !podaci[kljuc].trim()) {
      return res.status(400).json({ message: "Neispravna ili prazna polja!" });
    }
  }

  const { username, password } = podaci;

  if (Buffer.byteLength(password, "utf8") > 72) {
    return res.status(400).json({
      message: "Lozinka ne smije biti dulja od 72 bajta!",
    });
  }

  try {
    const [rows] = await db.execute(
      "SELECT id, username, password_hash FROM clubs WHERE username = ?",
      [username],
    );

    if (rows.length == 0) {
      return res
        .status(401)
        .json({ message: "Neispravno korisnicko ime ili lozinka!" });
    }

    const klub = rows[0];

    const ispravna_lozinka = await bcrypt.compare(password, klub.password_hash);

    if (!ispravna_lozinka) {
      return res
        .status(401)
        .json({ message: "Neispravno korisnicko ime ili lozinka!" });
    }

    const token = jwt.sign({ club_id: klub.id }, process.env.JWT_SECRET, {
      expiresIn: "24h",
    });

    return res.status(200).json({ message: "Uspjesna prijava!", token: token });
  } catch (error) {
    console.log(error.message);

    return res.status(500).json({
      message: "Greska prilikom prijave kluba!",
    });
  }
});

// dohvat prijavljenog kluba
router.get("/current_club", auth_middleware, async function (req, res) {
  try {
    const [rows] = await db.execute(
      "SELECT id, name, username, email, sport, address, phone, default_fee, created_at FROM clubs WHERE id = ?",
      [req.club_id],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        message: "Klub ne postoji",
      });
    }

    return res.status(200).json(rows[0]);
  } catch (error) {
    console.log(error.message);
    return res.status(500).json({
      message: "Greska prilikom dohvacanja kluba!",
    });
  }
});

export default router;
