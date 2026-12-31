import express from "express";
import cors from "cors";

import db from "./database/db.js";

import auth_router from "./routes/auth.js";

import members_router from "./routes/members.js";

import membership_fees_router from "./routes/membership_fees.js";

import payments_router from "./routes/payments.js";

import trainings_router from "./routes/trainings.js";

import attendance_router from "./routes/attendance.js";

import measurements_router from "./routes/measurements.js";

import settings_router from "./routes/settings.js";

import statistics_router from "./routes/statistics.js";

const app = express();

const PORT = 3000;

app.use(express.json());
app.use(cors());
app.use("/api/auth", auth_router);
app.use("/api/members", members_router);
app.use("/api/membership_fees", membership_fees_router);
app.use("/api/payments", payments_router);
app.use("/api/trainings", trainings_router);
app.use("/api/attendance", attendance_router);
app.use("/api/measurements", measurements_router);
app.use("/api/settings", settings_router);
app.use("/api/statistics", statistics_router);

// ---------------------------------------------------------
app.get("/", function (req, res) {
  res.send("Dobrodosli u ClubFlow aplikaciju!");
});

// ---------------------------------------------------------
try {
  await db.query("SELECT 1");
  console.log("Uspjesno povezivanje s MySQL bazom!");
} catch (error) {
  console.log("Greska pri povezivanju s bazom", error.message);
}

// =========================================================
app.listen(PORT, function () {
  console.log(`Server je pokrenut na http://localhost:${PORT}`);
});
