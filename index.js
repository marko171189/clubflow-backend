import express from "express";
import cors from "cors";

import db from "./database/db.js";

import auth_router from "./routes/auth.js";

const app = express();

const PORT = 3000;

app.use(express.json());
app.use(cors());
app.use("/api/auth", auth_router);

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
