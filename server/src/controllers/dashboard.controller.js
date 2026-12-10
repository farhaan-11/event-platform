// Controllers only handle req/res. The real work is in services/dashboard.service.js.

import { sendSuccess } from "../utils/response.js";
import * as dashboardService from "../services/dashboard.service.js";

export async function getDashboard(req, res) {
  const dashboard = await dashboardService.getDashboard(req.organization._id);
  sendSuccess(res, dashboard);
}
