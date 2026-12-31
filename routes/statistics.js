import express from "express";
import db from "../database/db.js";
import auth_middleware from "../middleware/auth.js";

const router = express.Router();

router.use(auth_middleware);

// dohvacanje mjesecnih prihoda
router.get("/monthly_revenue", async function (req, res) {
  const club_id = req.club_id;
  const year = Number(req.query.year);

  const current_year = new Date().getFullYear();

  if (!Number.isInteger(year) || year < 2000 || year > current_year) {
    return res.status(400).json({ message: "Neispravna godina!" });
  }

  try {
    const [results] = await db.execute(
      `SELECT 
        MONTH(payments.payment_date) AS mjesec,
        SUM(payments.amount) AS ukupni_prihodi
        FROM membership_fees
        INNER JOIN payments ON membership_fees.id = payments.membership_fee_id
        INNER JOIN members ON membership_fees.member_id = members.id
        WHERE YEAR(payments.payment_date) = ? 
        AND members.club_id = ?
        GROUP BY MONTH(payments.payment_date)
        ORDER BY mjesec ASC;`,
      [year, club_id],
    );

    return res.status(200).json(results);
  } catch (error) {
    console.log(error.message);

    return res
      .status(500)
      .json({ message: "Greska prilikom dohvacanja mjesecnih prihoda!" });
  }
});

// dohvacanje godisnjih prihoda
router.get("/yearly_revenue", async function (req, res) {
  const club_id = req.club_id;

  try {
    const [results] = await db.execute(
      `
        SELECT SUM(payments.amount) AS ukupni_prihodi, YEAR(payments.payment_date) AS godina
        FROM payments
        INNER JOIN membership_fees ON payments.membership_fee_id = membership_fees.id
        INNER JOIN members ON membership_fees.member_id = members.id
        WHERE members.club_id = ?
        GROUP BY godina
        ORDER BY godina ASC;`,
      [club_id],
    );

    return res.status(200).json(results);
  } catch (error) {
    console.log(error.message);

    return res
      .status(500)
      .json({ message: "Greska prilikom dohvacanja godisnjih prihoda!" });
  }
});

// dohvacanje ukupnih dugovanja
router.get("/debt", async function (req, res) {
  const club_id = req.club_id;

  let connection;

  try {
    connection = await db.getConnection();

    await connection.query("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ");

    // pocetak transakcije
    await connection.beginTransaction();

    const [obligations] = await connection.execute(
      `
        SELECT COALESCE(SUM(membership_fees.amount), 0) AS ukupne_obveze
        FROM membership_fees
        INNER JOIN members ON membership_fees.member_id = members.id
        WHERE members.club_id = ?;`,
      [club_id],
    );

    const [payments] = await connection.execute(
      `
        SELECT COALESCE(SUM(payments.amount), 0) AS ukupno_uplaceno
        FROM payments
        INNER JOIN membership_fees ON payments.membership_fee_id = membership_fees.id
        INNER JOIN members ON membership_fees.member_id = members.id
        WHERE members.club_id = ?;`,
      [club_id],
    );

    const total_obligations = Number(obligations[0].ukupne_obveze);
    const total_payments = Number(payments[0].ukupno_uplaceno);

    const total_debt =
      Math.round((total_obligations - total_payments) * 100) / 100;

    // potvrda transakcije
    await connection.commit();

    return res.status(200).json({
      ukupne_obveze: total_obligations,
      ukupno_uplaceno: total_payments,
      ukupno_dugovanje: total_debt,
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
      message: "Greska prilikom dohvacanja ukupnih dugovanja!",
    });
  } finally {
    // oslobadanje konekcije
    if (connection) {
      connection.release();
    }
  }
});

// dohvacanje novih clanova po mjesecima
router.get("/monthly_members", async function (req, res) {
  const club_id = req.club_id;
  const year = Number(req.query.year);

  const current_year = new Date().getFullYear();

  if (!Number.isInteger(year) || year < 2000 || year > current_year) {
    return res.status(400).json({ message: "Neispravna godina!" });
  }

  try {
    const [results] = await db.execute(
      `
        SELECT MONTH(members.join_date) AS mjesec, COUNT(members.id) AS broj_novih_clanova
        FROM members
        WHERE YEAR(members.join_date) = ? AND members.club_id = ?
        GROUP BY mjesec
        ORDER BY mjesec ASC;`,
      [year, club_id],
    );

    return res.status(200).json(results);
  } catch (error) {
    console.log(error.message);

    return res.status(500).json({
      message: "Greska prilikom dohvacanja novih clanova po mjesecima!",
    });
  }
});

// dohvacanje statistike prisutnosti po mjesecima
router.get("/monthly_attendance", async function (req, res) {
  const club_id = req.club_id;

  const year = Number(req.query.year);
  const current_year = new Date().getFullYear();

  if (!Number.isInteger(year) || year < 2000 || year > current_year) {
    return res.status(400).json({ message: "Neispravna godina!" });
  }

  try {
    const [results] = await db.execute(
      `
        SELECT MONTH(trainings.training_date) AS mjesec, COUNT(DISTINCT(trainings.id)) AS broj_treninga, COUNT(attendance.id) AS broj_dolazaka
        FROM trainings
        LEFT JOIN attendance ON trainings.id = attendance.training_id
        WHERE YEAR(trainings.training_date) = ? AND trainings.club_id = ?
        GROUP BY mjesec
        ORDER BY mjesec ASC;`,
      [year, club_id],
    );

    return res.status(200).json(results);
  } catch (error) {
    console.log(error.message);

    return res.status(500).json({
      message:
        "Greska prilikom dohvacanja statistike prisutnosti po mjesecima!",
    });
  }
});

export default router;
