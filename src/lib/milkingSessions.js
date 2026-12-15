import { farmHour } from './localDate';

// The milking sessions a farm can milk, in the day's order: the backend's session names
// (PATCH /farm/settings accepts these, each once). Which ones a farm milks is the session's
// `milking_sessions` (BR-034); words for each come from sessionLabel (i18n/production).
export const MILKING_SESSIONS = Object.freeze(['Morning', 'Midday', 'Evening']);

/** The same sessions as the milk forms hold them (lower case, as the forms send them). */
export const FORM_SESSIONS = Object.freeze(MILKING_SESSIONS.map((name) => name.toLowerCase()));

/** The farm's sessions from the session, in the backend's order; [] when not sent. */
export function farmMilkingSessions(user) {
  return Array.isArray(user?.milking_sessions) ? user.milking_sessions : [];
}

// When each session starts on the farm's clock, for suggesting the session of a new record.
const SESSION_START_HOUR = Object.freeze({ Morning: 0, Midday: 11, Evening: 16 });

/**
 * The session to suggest for a new milk record at `hour` (0–23, farm clock): Morning before
 * 11:00, Midday 11:00–15:59, Evening from 16:00, among the farm's own sessions (all three when
 * not sent): the latest one that has started. A suggestion only; the farmer can change it.
 */
export function sessionForHour(farmSessions, hour) {
  const listed = Array.isArray(farmSessions) && farmSessions.length > 0 ? farmSessions : MILKING_SESSIONS;
  const offered = MILKING_SESSIONS.filter((name) => listed.includes(name));
  if (offered.length === 0) return MILKING_SESSIONS[0];
  const started = offered.filter((name) => SESSION_START_HOUR[name] <= hour);
  return started.length > 0 ? started[started.length - 1] : offered[0];
}

/** The session (backend name) to suggest for a new record now, for the signed-in farm. */
export function suggestedSession(user, now = new Date()) {
  return sessionForHour(farmMilkingSessions(user), farmHour(now));
}
