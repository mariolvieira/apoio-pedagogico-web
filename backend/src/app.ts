import express from "express";
import cors from "cors";
import presetsRoutes from "./routes/presetsRoutes.js";

const app = express();

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "*",
    methods: ["GET", "POST"],
  }),
);
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "a4-pedagogico-backend" });
});

app.use("/api", presetsRoutes);

export default app;
