import express from "express";
import db from "../database/db.js";
import auth_middleware from "../middleware/auth.js";

const router = express.Router();

router.use(auth_middleware);

// dohvacanje svih clanarina i dugovanja
router.get("/", async function (req, res) {
  const club_id = req.club_id;

  try {
    const [results] = await db.execute(
      `SELECT
        membership_fees.id,
        membership_fees.member_id,
        members.first_name,
        members.last_name,
        membership_fees.year,
        membership_fees.month,
        membership_fees.amount,
        COALESCE(SUM(payments.amount), 0) AS ukupno_uplaceno,
        membership_fees.amount - COALESCE(SUM(payments.amount), 0) AS dugovanje
        FROM membership_fees
        INNER JOIN members
        ON membership_fees.member_id = members.id
        LEFT JOIN payments
        ON membership_fees.id = payments.membership_fee_id
        WHERE members.club_id = ?
        GROUP BY
          membership_fees.id,
          membership_fees.member_id,
          members.first_name,
          members.last_name,
          membership_fees.year,
          membership_fees.month,
          membership_fees.amount`,
      [club_id],
    );

    return res.status(200).json(results);
  } catch (error) {
    console.log(error.message);
    return res.status(500).json({
      message: "Greska prilikom dohvacanja clanarina!",
    });
  }
});

// generiranje mjesecnih clanarina
router.post("/generate", async function (req, res) {
  const club_id = req.club_id;
  const { year, month } = req.body || {};

  if (!Number.isInteger(year) || year < 2000 || year > 9999) {
    return res.status(400).json({ message: "Neispravan unos godine!" });
  }

  if (!Number.isInteger(month) || month < 1 || month > 12) {
    return res.status(400).json({ message: "Neispravan unos mjeseca!" });
  }

  let connection;

  try {
    connection = await db.getConnection();

    // postavljanje izolacijske razine
    await connection.query("SET TRANSACTION ISOLATION LEVEL READ COMMITTED");

    // pocetak transakcije
    await connection.beginTransaction();

    // dohvacanje zadane clanarine i zakljucavanje kluba
    const [results] = await connection.execute(
      "SELECT default_fee FROM clubs WHERE id = ? FOR UPDATE",
      [club_id],
    );

    if (results.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Klub ne postoji!",
      });
    }

    const default_fee = results[0].default_fee;

    // priprema datuma
    const datum = `${year}-${String(month).padStart(2, "0")}-01`;

    // dohvacanje aktivnih clanova
    const [members] = await connection.execute(
      "SELECT id FROM members WHERE club_id = ? AND is_active = 1 AND deleted_at IS NULL AND join_date <= LAST_DAY(?)",
      [club_id, datum],
    );

    // provjera postojece clanarine
    let generated = 0;

    for (const member of members) {
      const [existing_fee] = await connection.execute(
        "SELECT id FROM membership_fees WHERE member_id = ? AND year = ? AND month = ?",
        [member.id, year, month],
      );

      if (existing_fee.length > 0) {
        continue;
      }

      await connection.execute(
        "INSERT INTO membership_fees (member_id, year, month, amount) VALUES (?, ?, ?, ?)",
        [member.id, year, month, default_fee],
      );

      generated++;
    }

    // potvrda transakcije
    await connection.commit();

    return res.status(200).json({
      message: "Generiranje clanarina zavrseno!",
      generated: generated,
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
      message: "Neuspjesno generiranje clanarine!",
    });
  } finally {
    // oslobadanje konekcije
    if (connection) {
      connection.release();
    }
  }
});
export default router;
