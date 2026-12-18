import { apiRequest } from "../api/request";

// Coalesce repeated submissions in this document without persisting contact details.
// CRM matching across devices and registration are exclusively BI responsibilities.
const requests = new Map<string, Promise<unknown>>();
export function requestInformation(body: { email?: string; phone?: string; source: string; [key: string]: unknown }) {
  const key = body.source + ":" + (body.email?.trim().toLowerCase() || body.phone?.replace(/\D/g, ""));
  const previous = requests.get(key);
  if (previous) return previous;
  const request = apiRequest("/api/v1/crm/lead", { method: "POST", body: JSON.stringify(body) });
  requests.set(key, request);
  request.then(() => setTimeout(() => requests.delete(key), 300000), () => requests.delete(key));
  return request;
}
