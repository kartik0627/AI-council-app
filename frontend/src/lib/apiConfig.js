// Backend API base URL — proxied through Vite in dev, direct in prod
export const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";
