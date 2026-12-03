import {
  getTrainSchedule,
  addTrainStop,
  editTrainStop,
  deleteTrainStop,
} from "../controllers/train-schedule.controller.mjs";
import { wrap } from "../http/api-handler.mjs";

export function registerTrainScheduleRoutes(app) {
  app.get("/api/schedule", wrap(getTrainSchedule));
  app.post("/api/schedule", wrap(addTrainStop));
  app.patch("/api/schedule", wrap(editTrainStop));
  app.delete("/api/schedule", wrap(deleteTrainStop));
}
