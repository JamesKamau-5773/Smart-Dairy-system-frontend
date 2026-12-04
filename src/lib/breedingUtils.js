import {
  formatCowIdentity,
  normalizeCowIdentity,
  resolveCowIdentityFromHerd,
} from './cowIdentity';
import { toLocalIsoDate } from './localDate';
import { reportError } from './telemetry';

/**
 * Takes a raw form data object for a breeding log entry and transforms it
 * into a clean, consistent payload suitable for the backend API.
 * This ensures that the API always receives data in the expected format.
 *
 * @param {object} formData - The raw data from the breeding log form.
 * @returns {object | null} A structured payload for the API, or null if validation fails.
 */
export function normalizeBreedingLogPayload(formData) {
  if (!formData) {
    reportError(new Error('normalizeBreedingLogPayload received no form data'), { where: 'breedingUtils.normalize' });
    return null;
  }

  const providedBy = formData.semenSource === 'vet_provided' ? 'VET' : 'FARM';
  const cowId = formData.animal_id || formData.cowId || formData.cow_id;
  const inseminationDate = formData.eventDate || formData.event_date || formData.insemination_date || formData.aiDate;
  const inseminationTime = formData.insemination_time || formData.aiTime || formData.time || null;
  const serviceFee = formData.service_fee ?? formData.serviceFee ?? formData.total_cost ?? null;

  const payload = {
    cow_id: cowId,
    insemination_date: inseminationDate,
    insemination_time: inseminationTime,
    event_type: formData.eventType || formData.event_type || 'INSEMINATION',
    technician_name: formData.technician_name || formData.technician || null,
    owner_name: formData.owner_name || formData.ownerName || null,
    farm_location: formData.farm_location || formData.farmLocation || null,
    certificate_number: formData.certificate_number || formData.certificateNumber || null,
    service_fee: serviceFee == null || serviceFee === '' ? null : Number(serviceFee),
    is_repeat_service: Boolean(formData.is_repeat_service ?? formData.isRepeatService ?? false),
    provided_by: providedBy,
    semen_id: formData.sire_id || formData.sireId || formData.semen_id || formData.sireCode || null,
    sire_pta_scores: formData.sire_pta_scores ?? formData.sirePTAScores ?? null,
    notes: formData.notes || formData.note || '',
    heat_observation_id: formData.heat_observation_id ?? formData.heatObservationId ?? null,
  };

  if (!payload.cow_id || !payload.insemination_date) {
    reportError(new Error('Breeding log payload is missing cow_id or insemination_date'), { where: 'breedingUtils.normalize' });
    return null;
  }

  return payload;
}

export function normalizeSemenInventory(item = {}) {
  const stableId = item.id ?? item.item_id ?? item.straw_code ?? item.code ?? item.bull_code ?? item.bull_name ?? item.name;

  return {
    id: String(stableId ?? '').trim() || `bull-${Date.now()}`,
    name: item.name ?? item.bull_name ?? 'Unnamed Bull',
    code: item.code ?? item.bull_code ?? item.straw_code ?? '',
    strawsLeft: Number(item.strawsLeft ?? item.straws_left ?? item.stock_level ?? item.quantity ?? 0),
    improves: item.improves ?? item.breed_improvement ?? item.breed ?? item.best_for ?? item.purpose ?? '',
  };
}

export function normalizeBreedingLog(log = {}) {
  const rawAiDate = log.aiDate
    ?? log.ai_date
    ?? log.insemination_date
    ?? log.service_date
    ?? log.event_date
    ?? log.date
    ?? log.created_at
    ?? '';
  const aiDate = normalizeDateForApi(rawAiDate) || '';
  // Days since AI, both check dates and whether each check is due are the backend's
  // (BreedingService): nothing is counted from the AI date here. Null when not sent.
  const rawDaysPostAI = log.daysPostAI ?? log.days_post_ai ?? null;
  const daysPostAI = rawDaysPostAI === null || rawDaysPostAI === '' || !Number.isFinite(Number(rawDaysPostAI))
    ? null
    : Number(rawDaysPostAI);
  const expectedCalvingDate = log.expectedCalvingDate ?? log.expected_calving_date ?? log.calving_due_date ?? null;
  // AI date + 45 days (it was + 21 before the backend split the checks).
  const pregnancyCheckDate = log.pregnancyCheckDate ?? log.pregnancy_check_date ?? log.pregnancy_check ?? null;
  // AI date + 21 days.
  const returnToHeatCheckDate = log.returnToHeatCheckDate ?? log.return_to_heat_check_date ?? null;
  const rawStatus = String(log.status ?? log.check_status ?? log.outcome_status ?? 'Pending').trim().toLowerCase();
  let status = 'Pending';
  const rawProvidedBy = String(log.provided_by ?? '').trim().toLowerCase();
  const rawSource = String(log.semenSource ?? log.semen_source ?? '').trim().toLowerCase();
  const rawSourceLabel = String(log.semen_source_label ?? '').trim().toLowerCase();
  const cowId = String(
    log.cowId
    ?? log.cow_id
    ?? log.cow_tag
    ?? log.tag_number
    ?? log.animal_id
    ?? log.cow
    ?? ''
  ).trim();
  const cowName = String(
    log.cowName
    ?? log.cow_name
    ?? log.animal_name
    ?? log.name
    ?? ''
  ).trim();

  if (['pregnant', 'in-calf', 'incalf', 'confirmed_pregnant'].includes(rawStatus)) {
    status = 'Pregnant';
  } else if (['failed', 'failure'].includes(rawStatus)) {
    status = 'Failed';
  } else if (['open', 'not pregnant', 'not_pregnant', 'negative'].includes(rawStatus)) {
    status = 'Open';
  } else if (['pending', 'pending check', 'pending_check', 'awaiting_check', 'awaiting'].includes(rawStatus)) {
    status = 'Pending';
  }

  const ptaScores = log.sire_pta_scores ?? log.sirePTAScores ?? {};

  return {
    id: log.id ?? log.log_id ?? log.breeding_log_id ?? `log-${Date.now()}`,
    cowId,
    cowName,
    aiDate,
    aiTime: log.aiTime ?? log.ai_time ?? log.insemination_time ?? '',
    sireCode: log.sireCode
      ?? log.sire_code
      ?? log.semen_id
      ?? log.external_sire_code
      ?? log.straw_code
      ?? log.bull_code
      ?? log.bull_name
      ?? '',
    semenSource: rawSource
      || (rawProvidedBy === 'vet' ? 'vet_provided' : '')
      || (rawProvidedBy === 'farm' ? 'farm_stock' : '')
      || (rawProvidedBy === 'inventory' ? 'farm_stock' : '')
      || (rawSourceLabel.includes('vet') ? 'vet_provided' : '')
      || (rawSourceLabel.includes('farm') || rawSourceLabel.includes('stock') ? 'farm_stock' : 'unknown'),
    expectedCalvingDate,
    pregnancyCheckDate,
    returnToHeatCheckDate,
    certificateImageUrl: log.certificateImageUrl ?? log.certificate_image_url ?? log.certificate_url ?? null,
    certificateNumber: log.certificateNumber ?? log.certificate_number ?? null,
    technician: log.technician ?? log.technician_name ?? '',
    ownerName: log.ownerName ?? log.owner_name ?? '',
    farmLocation: log.farmLocation ?? log.farm_location ?? '',
    serviceFee: log.serviceFee ?? log.service_fee ?? '',
    isRepeatService: Boolean(log.isRepeatService ?? log.is_repeat_service ?? false),
    milkVolumePta: ptaScores.milk_volume ?? '',
    heatObservationId: log.heatObservationId ?? log.heat_observation_id ?? null,
    daysPostAI,
    returnToHeatCheckDue: (log.returnToHeatCheckDue ?? log.return_to_heat_check_due) === true,
    pregnancyCheckDue: (log.pregnancyCheckDue ?? log.pregnancy_check_due) === true,
    status,
    notes: log.note ?? log.notes ?? '',
    // When the backend last changed the record. TODO(BR-025): confirm `updated_at` is sent.
    updatedAt: log.updatedAt ?? log.updated_at ?? null,
  };
}

/** "Malaika · KE-0046": how a breeding record names its cow. */
export function formatBreedingCowLabel(log = {}) {
  return formatCowIdentity({ cowName: log.cowName, cowTag: log.cowTag });
}

export function filterBreedingHistory(history, filter = 'All', searchTerm = '') {
  const normalizedSearch = searchTerm.trim().toLowerCase();

  return history
    .filter((entry) => filter === 'All' || entry.status === filter)
    .filter((entry) => !normalizedSearch || [entry.cowName, entry.cowTag, entry.cowId]
      .some((value) => String(value ?? '').toLowerCase().includes(normalizedSearch)))
    .slice()
    // Newest AI service first (YYYY-MM-DD compares as text); records without an AI date last.
    .sort((left, right) => String(right.aiDate ?? '').localeCompare(String(left.aiDate ?? '')));
}

export function normalizeHerdOption(cow = {}) {
  const { recordId, earTag: tagNumber, name } = normalizeCowIdentity(cow);
  const id = tagNumber || recordId;
  const display = formatCowIdentity({ name, earTag: tagNumber }, name || id);

  return {
    id,
    recordId,
    tagNumber,
    name,
    display,
  };
}

export function enrichBreedingLogCowIdentity(log = {}, herdOptions = []) {
  const identity = resolveCowIdentityFromHerd(
    { cowId: log.cowId, cowName: log.cowName, cowTag: log.cowTag },
    herdOptions,
  );

  return {
    ...log,
    cowName: identity.name,
    cowTag: identity.earTag,
  };
}

export function normalizeDateForApi(rawDate = '') {
  const input = String(rawDate ?? '').trim();
  if (!input) return '';

  if (/^\d{4}-\d{2}-\d{2}$/.test(input)) {
    return input;
  }

  return toLocalIsoDate(input) ?? '';
}

export function normalizeSemenCode(rawCode = '') {
  return String(rawCode ?? '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '-')
    .replace(/[^A-Z0-9-]/g, '');
}

export function resolveCowId(rawValue = '', herdOptions = []) {
  const input = String(rawValue).trim();
  if (!input) return '';

  const exact = herdOptions.find((option) => (
    option.id.toLowerCase() === input.toLowerCase()
    || option.name.toLowerCase() === input.toLowerCase()
    || option.display.toLowerCase() === input.toLowerCase()
  ));

  if (exact?.id) {
    return exact.id;
  }

  const parsedFromDisplay = input.match(/^([^()]+)\s*\(/);
  if (parsedFromDisplay?.[1]) {
    return parsedFromDisplay[1].trim();
  }

  return input;
}

export function resolveCowIdentity(rawValue = '', herdOptions = []) {
  const input = String(rawValue).trim();
  if (!input) return { id: '', name: '', earTag: '' };

  const exact = herdOptions.find((option) => (
    option.id.toLowerCase() === input.toLowerCase()
    || option.recordId.toLowerCase() === input.toLowerCase()
    || option.tagNumber.toLowerCase() === input.toLowerCase()
    || option.name.toLowerCase() === input.toLowerCase()
    || option.display.toLowerCase() === input.toLowerCase()
  ));

  if (exact) {
    return {
      id: exact.recordId || exact.id,
      name: exact.name || '',
      earTag: exact.tagNumber || exact.id,
    };
  }

  const parsedFromDisplay = input.match(/^([^()]+)\s*\(([^)]+)\)$/);
  if (parsedFromDisplay) {
    return {
      id: parsedFromDisplay[1].trim(),
      name: parsedFromDisplay[2].trim(),
      earTag: parsedFromDisplay[1].trim(),
    };
  }

  return { id: resolveCowId(input, herdOptions), name: '', earTag: '' };
}
