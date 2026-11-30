// The milking sessions a farm can milk, in the day's order: the backend's session names
// (PATCH /farm/settings accepts these, each once). Which ones a farm milks is the session's
// `milking_sessions` (BR-034); words for each come from sessionLabel (i18n/production).
export const MILKING_SESSIONS = Object.freeze(['Morning', 'Midday', 'Evening']);

/** The farm's sessions from the session, in the backend's order; [] when not sent. */
export function farmMilkingSessions(user) {
  return Array.isArray(user?.milking_sessions) ? user.milking_sessions : [];
}
