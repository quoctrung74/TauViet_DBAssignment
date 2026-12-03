import {
  getCrewAssignments,
  addCrewAssignment,
  editCrewAssignment,
  deleteCrewAssignment,
} from "../controllers/crew-assignments.controller.mjs";
import { wrap } from "../http/api-handler.mjs";

export function registerCrewAssignmentRoutes(app) {
  app.get("/api/assignments", wrap(getCrewAssignments));
  app.post("/api/assignments", wrap(addCrewAssignment));
  app.put("/api/assignments", wrap(editCrewAssignment));
  app.delete("/api/assignments", wrap(deleteCrewAssignment));
}
