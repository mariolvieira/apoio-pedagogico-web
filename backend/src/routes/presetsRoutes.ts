import { Router } from "express";
import {
  createBingoSheet,
  createPreset,
  listPresets,
} from "../controllers/presetsController.js";

const router = Router();

router.get("/presets", listPresets);
router.post("/presets", createPreset);
router.post("/bingo/generate", createBingoSheet);

export default router;
