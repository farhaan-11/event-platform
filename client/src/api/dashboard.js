// Call for the dashboard (SPEC §3 GET /api/dashboard).

import { apiClient } from "./client.js";

// { counts: { totalEvents, activeEvents, totalRegistrations }, recentRegistrations: [...] }
export async function getDashboard() {
  const response = await apiClient.get("/dashboard");
  return response.data.data;
}
