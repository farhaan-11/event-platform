// Controllers for the public event page. No login: anyone with the link can call these.

import { sendSuccess } from "../utils/response.js";
import * as publicService from "../services/public.service.js";

export async function getPublicEvent(req, res) {
  const pageData = await publicService.getPublicEvent(req.params.slug);
  sendSuccess(res, pageData);
}
