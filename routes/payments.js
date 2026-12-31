import express from "express";
import db from "../database/db.js";
import auth_middleware from "../middleware/auth.js";

const router = express.Router();

router.use(auth_middleware);

// dohvacanje svih uplata
router.get("/", async function (req, res) {
  const club_id = req.club_id;

  try {
    const [results] = await db.execute(
      `SELECT
        payments.id,
        payments.membership_fee_id,
        members.first_name,
        members.last_name,
        membership_fees.year,
        membership_fees.month,
        payments.amount,
        payments.payment_date
        FROM payments
        INNER JOIN membership_fees
        ON payments.membership_fee_id = membership_fees.id
        INNER JOIN members
        ON membership_fees.member_id = members.id
        WHERE members.club_id = ?`,
      [club_id],
    );

    return res.status(200).json(results);
  } catch (error) {
    console.log(error.message);

    return res
      .status(500)
      .json({ message: "Greska prilikom dohvacanja uplata!" });
  }
});

// evidentiranje uplate
router.post("/", async function (req, res) {
  const club_id = req.club_id;
  const { membership_fee_id, amount, payment_date } = req.body || {};

  if (!Number.isInteger(membership_fee_id) || membership_fee_id <= 0) {
    return res.status(400).json({ message: "Neispravan ID clanarine!" });
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ message: "Neispravan unos uplate!" });
  }

  if (typeof payment_date !== "string" || !payment_date.trim()) {
    return res.status(400).json({ message: "Neispravan datum uplate!" });
  }

  const date_regex = /^\d{4}-\d{2}-\d{2}$/;

  if (!date_regex.test(payment_date)) {
    return res.status(400).json({
      message: "Datum mora biti u formatu YYYY-MM-DD!",
    });
  }

  const datum_uplate = new Date(payment_date);

  if (
    isNaN(datum_uplate.getTime()) ||
    datum_uplate.toISOString().slice(0, 10) !== payment_date
  ) {
    return res.status(400).json({
      message: "Neispravan datum uplate!",
    });
  }

  const iznos_uplate = Math.round(amount * 100);

  if (iznos_uplate <= 0 || iznos_uplate / 100 !== amount) {
    return res.status(400).json({
      message:
        "Iznos uplate mora biti pozitivan i imati najvise dvije decimale!",
    });
  }

  let connection;

  try {
    connection = await db.getConnection();

    // postavljanje izolacijske razine
    await connection.query("SET TRANSACTION ISOLATION LEVEL READ COMMITTED");

    // pocetak transakcije
    await connection.beginTransaction();

    // dohvacanje i zakljucavanje clanarine
    const [results] = await connection.execute(
      `SELECT membership_fees.id, membership_fees.amount
        FROM membership_fees
        INNER JOIN members
        ON membership_fees.member_id = members.id
        WHERE membership_fees.id = ? AND members.club_id = ?
        FOR UPDATE`,
      [membership_fee_id, club_id],
    );

    if (results.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Clanarina ne postoji!",
      });
    }

    const iznos_clanarine = Number(results[0].amount);

    const [payments] = await connection.execute(
      `SELECT COALESCE(SUM(amount), 0) AS ukupno_uplaceno
        FROM payments
        WHERE membership_fee_id = ?`,
      [membership_fee_id],
    );

    const ukupno_uplaceno = Number(payments[0].ukupno_uplaceno);

    const dugovanje =
      Math.round(iznos_clanarine * 100) - Math.round(ukupno_uplaceno * 100);

    if (iznos_uplate > dugovanje) {
      await connection.rollback();

      return res.status(400).json({
        message: "Iznos uplate veći je od preostalog dugovanja!",
      });
    }

    const [result] = await connection.execute(
      `INSERT INTO payments (membership_fee_id, amount, payment_date)
        VALUES (?, ?, ?)`,
      [membership_fee_id, amount, payment_date],
    );

    // potvrda transakcije
    await connection.commit();

    return res.status(201).json({
      message: "Uplata uspjesno evidentirana!",
      id: result.insertId,
    });
  } catch (error) {
    // ponistavanje transakcije
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollback_error) {
        console.log(rollback_error.message);
        connection.destroy();
        connection = null;
      }
    }

    console.log(error.message);

    return res.status(500).json({
      message: "Greska prilikom evidentiranja uplate!",
    });
  } finally {
    // oslobadanje konekcije
    if (connection) {
      connection.release();
    }
  }
});

export default router;
