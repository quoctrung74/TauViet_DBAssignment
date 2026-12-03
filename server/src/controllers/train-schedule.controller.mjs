import {
  listTrainStops,
  insertTrainStop,
  updateTrainStop,
  removeTrainStop,
  scheduleTrigger,
} from "../models/train-schedule.model.mjs";

export async function getTrainSchedule(req, res) {
  res.json({ source: "postgresql", schedule: await listTrainStops(req.query.trainId) });
}

export async function addTrainStop(req, res) {
  const created = await insertTrainStop(req.body || {});
  if (!created) return res.status(404).json({ error: "Không tìm thấy chuyến tàu." });
  res.status(201).json({ created, trigger: scheduleTrigger });
}

export async function editTrainStop(req, res) {
  const updated = await updateTrainStop(req.body || {});
  if (!updated) return res.status(404).json({ error: "Không tìm thấy ga trong chuyến." });
  res.json({ updated, trigger: scheduleTrigger });
}

export async function deleteTrainStop(req, res) {
  const deleted = await removeTrainStop(req.body || {});
  if (!deleted) return res.status(404).json({ error: "Không tìm thấy ga trong chuyến." });
  res.json({ deleted, trigger: scheduleTrigger });
}
