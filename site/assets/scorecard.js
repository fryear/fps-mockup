// Local UI behavior only. No analytics, storage, network calls, or form submission.
// Area score = average answer / 2 * 100. Unanswered optional questions are left out of that average.
// Preview scorecard only. Overall weights sum to 100:
// financial 24, revenue 16, lease 12, team 16, systems 11, AI visibility 9, technology 12.
// Goal weights only rank weak answers. They do not change the score.
// q19 is optional. The overall score does not wait on it.
// q5 (lease terms) is required only when the office is leased or the owner is not sure.
// Owners are not scored on lease terms. The lease area is treated as complete for them.

const SCORE_WEIGHTS = { financial: 24, revenue: 16, lease: 12, team: 16, systems: 11, visibility: 9, technology: 12 };
const GOAL_WEIGHTS = {
  'sell-now': { financial: 30, revenue: 15, lease: 20, team: 20, systems: 15, visibility: 10, technology: 22 },
  'sell-later': { financial: 25, revenue: 25, lease: 10, team: 25, systems: 15, visibility: 18, technology: 16 },
  dso: { financial: 30, revenue: 20, lease: 10, team: 25, systems: 15, visibility: 25, technology: 30 },
};
const OPTIONAL_QUESTIONS = new Set(['q19']);
const AREAS = [
  { id: 'financial', label: 'Financial', questions: ['q1', 'q2', 'q3'] },
  { id: 'revenue', label: 'Revenue & payer', questions: ['q4'] },
  { id: 'lease', label: 'Lease & premises', questions: ['q5'] },
  { id: 'team', label: 'Team & owner dependence', questions: ['q6', 'q7'] },
  { id: 'systems', label: 'Systems & transition', questions: ['q8', 'q9', 'q10'] },
  { id: 'visibility', label: 'AI & online visibility', questions: ['q11', 'q12', 'q13'], later: true },
  { id: 'technology', label: 'Technology & data', questions: ['q14', 'q15', 'q17', 'q18', 'q19'], later: true },
];
const FREE_QUESTIONS = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9', 'q10'];
const FOLLOW_QUESTIONS = ['q11', 'q12', 'q13', 'q14', 'q15', 'q17', 'q18', 'q19'];
const AREA_QUESTION_COUNT = { financial: 3, revenue: 1, lease: 1, team: 2, systems: 3, visibility: 3, technology: 5 };
const QUESTION_AREA = {
  q1: 'financial', q2: 'financial', q3: 'financial',
  q4: 'revenue',
  q5: 'lease',
  q6: 'team', q7: 'team',
  q8: 'systems', q9: 'systems', q10: 'systems',
  q11: 'visibility', q12: 'visibility', q13: 'visibility',
  q14: 'technology', q15: 'technology', q17: 'technology', q18: 'technology', q19: 'technology',
};
const FOLLOW_KEY = 'fpsScorecardFollowup';
const PREP_STORE = 'fpsScorecardPrepAnswers';
const PREP_QUESTIONS = ['q11', 'q12', 'q13', 'q14', 'q15', 'q17', 'q18', 'q19'];
const BOOK_URL = 'https://calendar.app.google/nm1B6wUECfpZQ2C9A';
const ACTION_DEFS = {
  q1: { area: 'financial', order: 1, title: 'Get three years of statements and tax returns, and reconcile collections.', who: 'CPA', doneWhen: 'Three years of statements and returns are in one place, and collections reconcile.', windowLabel: '30–60 days', estimate: 'about 1–2 months', days: 60 },
  q2: { area: 'financial', order: 2, title: 'List owner and one-time expenses with receipts, and include market pay for a replacement clinician.', who: 'Owner + CPA', doneWhen: 'Owner and one-time costs are listed with receipts, including market replacement-clinician pay.', windowLabel: '2–4 weeks', estimate: 'about 2–4 weeks', days: 28 },
  q3: { area: 'financial', order: 3, title: 'Start a monthly dashboard for collections, costs, and cash.', who: 'Owner', doneWhen: 'The monthly collections, costs, and cash dashboard has been reviewed for 90 days.', windowLabel: '90 days', estimate: 'about 3 months', days: 90 },
  q4: { area: 'revenue', order: 4, title: 'Export collections by payer and find the top payer’s share.', who: 'Owner', doneWhen: 'Collections by payer are exported and the top-payer share is known.', windowLabel: '2–4 weeks', estimate: 'about 2–4 weeks', days: 28 },
  q5: { area: 'lease', order: 5, title: 'A Frye Practice Sales broker can review your lease and real estate options with you (assignment, renewal options, landlord consent).', who: 'Frye Practice Sales', doneWhen: 'A Frye Practice Sales broker has reviewed assignment, renewal options, and landlord consent with you.', windowLabel: '30–90 days', estimate: 'about 1–3 months', days: 90 },
  q6: { area: 'team', order: 6, title: 'Measure owner production against associate and hygiene production, then write a coverage and retention plan.', who: 'Owner', doneWhen: 'Owner, associate, and hygiene output are measured, and a coverage and retention plan is written.', windowLabel: '6–18 months', estimate: '6–18 months', days: 540 },
  q7: { area: 'team', order: 7, title: 'Write down roles, compensation, and key agreements.', who: 'Owner', doneWhen: 'Roles, compensation, and agreements are documented.', windowLabel: '30–60 days', estimate: 'about 1–2 months', days: 60 },
  q8: { area: 'systems', order: 8, title: 'Build a monthly report pack you can repeat without a scramble.', who: 'Manager', doneWhen: 'A monthly report pack can be produced the same way each time.', windowLabel: '30–60 days', estimate: 'about 1–2 months', days: 60 },
  q9: { area: 'systems', order: 9, title: 'Compare a sale to an individual dentist, a DSO, and a PE recap on cash, equity, work term, and control.', who: 'Owner', doneWhen: 'Individual, DSO, and PE paths are compared on cash, equity, work term, and control.', windowLabel: '1–2 weeks', estimate: 'about 1–2 weeks', days: 14 },
  q10: { area: 'systems', order: 10, title: 'Write a one-page transition plan with a target date, your role, and your advisors.', who: 'Owner', doneWhen: 'A one-page plan names a target date, your future role, and your advisors.', windowLabel: '1–2 weeks', estimate: 'about 1–2 weeks', days: 14 },
  q11: { area: 'visibility', order: 11, title: 'Claim the Google Business Profile and make the hours, services, and phone number current.', who: 'Manager', doneWhen: 'The Google Business Profile is claimed, and hours, services, and the phone number match the practice.', windowLabel: '1–2 weeks', estimate: 'about 1–2 weeks', days: 14 },
  q12: { area: 'visibility', order: 12, title: 'Claim the ChatGPT Business Hub profile and keep the public details current.', who: 'Owner', doneWhen: 'The Business Hub profile is claimed, and the description, hours, and services are filled in.', windowLabel: '1–2 weeks', estimate: 'about 1–2 weeks', days: 14 },
  q13: { area: 'visibility', order: 13, title: 'Align hours, services, and insurance on Google, Yelp, and Healthgrades, and tend recent reviews.', who: 'Manager', doneWhen: 'Those listings match, and recent reviews are answered with the rating at 4.5 or higher.', windowLabel: '2–4 weeks', estimate: 'about 2–4 weeks', days: 28 },
  q14: { area: 'technology', order: 14, title: 'Confirm whether the practice software is cloud-based or on a server in the office.', who: 'Owner + dental IT partner', doneWhen: 'The software is identified as cloud-based or server-based.', windowLabel: '1–2 weeks', estimate: 'about 1–2 weeks', days: 14 },
  q15: { area: 'technology', order: 15, title: 'Plan the next computer refresh.', titleLow: 'Quick win: plan upgrades, and check Windows 11 and HIPAA readiness.', who: 'Owner + dental IT partner', doneWhen: 'Office computers are mostly 2 years or newer, or a replacement date is set. Windows 11 and HIPAA readiness are checked.', windowLabel: '30–90 days', estimate: 'about 1–3 months', days: 90 },
  q17: { area: 'technology', order: 17, title: 'Ask the IT provider for the monthly fee and a one-page list of what it covers.', who: 'Owner', doneWhen: 'The monthly IT fee and the work it covers are written down. Many offices pay about $500 to $2,000.', windowLabel: '1–2 weeks', estimate: 'about 1–2 weeks', days: 14 },
  q18: { area: 'technology', order: 18, title: 'Put collections, new patients, hygiene, overhead, and staff cost on one monthly page.', who: 'Owner', doneWhen: 'Those five numbers are reviewed together at least once a month.', windowLabel: '30–60 days', estimate: 'about 1–2 months', days: 60 },
  q19: { area: 'technology', order: 19, title: 'Finish a HIPAA risk assessment, test backups, and note the cybersecurity steps from the last 12 months.', who: 'Owner + dental IT partner', doneWhen: 'The risk assessment, a backup test, and the cybersecurity notes are from the last 12 months.', windowLabel: '30–60 days', estimate: 'about 1–2 months', days: 60, optional: true },
};
const TECH_NOTE = 'DSO buyers move every practice onto their own systems. Old computers, scattered software, and unclear data become a price cut in diligence.';
const SOFTWARE_LISTS = {
  dental: ['Dentrix', 'Eaglesoft', 'Open Dental', 'Curve', 'Denticon', 'Dentrix Ascend', 'tab32', 'Other'],
  veterinary: ['AVImark', 'Cornerstone (IDEXX)', 'ezyVet', 'Impromed', 'Shepherd', 'Digitail', 'Covetrus Pulse', 'Other'],
  chiropractic: ['ChiroTouch', 'Jane', 'ChiroFusion', 'Genesis Chiropractic Software', 'Eclipse', 'Other'],
  medical: ['athenahealth', 'eClinicalWorks', 'NextGen', 'ModMed', 'AdvancedMD', 'Epic', 'Kareo/Tebra', 'Other'],
};
const KIND_COPY = {
  dental: {
    goalGroup: 'Partner with a DSO',
    q7: 'Could the practice maintain patient care and revenue if you stepped away?',
    q10: 'Have you compared private-sale, DSO affiliation, and recap options?',
    q13: 'Align hours, services, and insurance on Google, Yelp, and Healthgrades, and tend recent reviews.',
    q18: 'Do you see collections, new patients, hygiene, overhead, and staff cost at least monthly, in one place?',
    q19: 'In the last 12 months, have you done a HIPAA risk assessment, checked backups, and reviewed cybersecurity?',
    ai: 'Patients and buyers now find practices through AI assistants as well as search. These answers score that path. A weak answer becomes an action. Changing your goal can move it up or down the list. It does not hide the gap.',
    tech: TECH_NOTE,
    nppes: 'Nearby dentists and specialists.',
    cbp: 'Number and size of dental offices.',
    oews: 'Local pay for hygienists, assistants and dentists.',
    qcew: 'Local dental job and wage trends.',
    q6title: 'Measure owner production against associate and hygiene production, then write a coverage and retention plan.',
    q6done: 'Owner, associate, and hygiene output are measured, and a coverage and retention plan is written.',
    q9title: 'Compare a sale to an individual dentist, a DSO, and a PE recap on cash, equity, work term, and control.',
    q9done: 'Individual, DSO, and PE paths are compared on cash, equity, work term, and control.',
    q18title: 'Put collections, new patients, hygiene, overhead, and staff cost on one monthly page.',
    itWho: 'dental IT partner',
    softwareLabel: 'Which main practice software do you use?',
  },
  veterinary: {
    goalGroup: 'Partner with a corporate group',
    q7: 'Could the practice maintain client and patient care and revenue if you stepped away?',
    q10: 'Have you compared a private sale, a corporate group, and a recap?',
    q13: 'Align hours, services, and insurance on Google, Yelp, and your main directory, and tend recent reviews.',
    q18: 'Do you see collections, new clients, wellness visits, overhead, and staff cost at least monthly, in one place?',
    q19: 'In the last 12 months, have you reviewed privacy, checked backups, and reviewed cybersecurity?',
    q13title: 'Align hours, services, and insurance on Google, Yelp, and your main directory, and tend recent reviews.',
    q15titleLow: 'Quick win: plan upgrades, and check Windows 11 and privacy readiness.',
    q15done: 'Office computers are mostly 2 years or newer, or a replacement date is set. Windows 11 and privacy readiness are checked.',
    q19title: 'Review privacy, test backups, and note the cybersecurity steps from the last 12 months.',
    q19done: 'The privacy review, a backup test, and the cybersecurity notes are from the last 12 months.',
    ai: 'Clients, patients, and buyers now find practices through AI assistants as well as search. These answers score that path. A weak answer becomes an action. Changing your goal can move it up or down the list. It does not hide the gap.',
    tech: 'Corporate buyers move every practice onto their own systems. Old computers, scattered software, and unclear data can become a price cut in diligence.',
    nppes: 'Nearby veterinarians and specialists.',
    cbp: 'Number and size of veterinary offices.',
    oews: 'Local pay for veterinarians, technicians, and assistants.',
    qcew: 'Local veterinary job and wage trends.',
    q6title: 'Measure owner production against associate vet and technician production, then write a coverage and retention plan.',
    q6done: 'Owner, associate, and technician output are measured, and a coverage and retention plan is written.',
    q9title: 'Compare a sale to an individual vet, a corporate group, and a recap on cash, equity, work term, and control.',
    q9done: 'Individual vet, corporate group, and recap paths are compared on cash, equity, work term, and control.',
    q18title: 'Put collections, new clients, wellness visits, overhead, and staff cost on one monthly page.',
    itWho: 'IT partner',
    softwareLabel: 'Which main practice software do you use?',
  },
  chiropractic: {
    goalGroup: 'Partner with a group',
    q7: 'Could the practice maintain patient care and revenue if you stepped away?',
    q10: 'Have you compared a private sale, joining a group, and a recap?',
    q13: 'Align hours, services, and insurance on Google, Yelp, and Healthgrades, and tend recent reviews.',
    q18: 'Do you see collections, new patients, recall visits, overhead, and staff cost at least monthly, in one place?',
    q19: 'In the last 12 months, have you done a HIPAA risk assessment, checked backups, and reviewed cybersecurity?',
    ai: 'Patients and buyers now find practices through AI assistants as well as search. These answers score that path. A weak answer becomes an action. Changing your goal can move it up or down the list. It does not hide the gap.',
    tech: 'Group buyers move every practice onto their own systems. Old computers, scattered software, and unclear data can become a price cut in diligence.',
    nppes: 'Nearby chiropractors.',
    cbp: 'Number and size of chiropractic offices.',
    oews: 'Local pay for chiropractors and assistants.',
    qcew: 'Local chiropractic job and wage trends.',
    q6title: 'Measure owner production against associate production and recall visits, then write a coverage and retention plan.',
    q6done: 'Owner and associate output, and recall visits, are measured, and a coverage and retention plan is written.',
    q9title: 'Compare a sale to an individual chiropractor, a group, and a recap on cash, equity, work term, and control.',
    q9done: 'Individual, group, and recap paths are compared on cash, equity, work term, and control.',
    q18title: 'Put collections, new patients, recall visits, overhead, and staff cost on one monthly page.',
    itWho: 'IT partner',
    softwareLabel: 'Which main practice software do you use?',
  },
  medical: {
    goalGroup: 'Partner with a group',
    q7: 'Could the practice maintain patient care and revenue if you stepped away?',
    q10: 'Have you compared a private sale, joining a group, and a recap?',
    q13: 'Align hours, services, and insurance on Google, Yelp, and Healthgrades, and tend recent reviews.',
    q18: 'Do you see collections, new patients, follow-up visits, overhead, and staff cost at least monthly, in one place?',
    q19: 'In the last 12 months, have you done a HIPAA risk assessment, checked backups, and reviewed cybersecurity?',
    ai: 'Patients and buyers now find practices through AI assistants as well as search. These answers score that path. A weak answer becomes an action. Changing your goal can move it up or down the list. It does not hide the gap.',
    tech: 'Group buyers move every practice onto their own systems. Old computers, scattered software, and unclear data can become a price cut in diligence.',
    nppes: 'Nearby physicians and specialists.',
    cbp: 'Number and size of medical offices.',
    oews: 'Local pay for physicians, nurses, and assistants.',
    qcew: 'Local medical job and wage trends.',
    q6title: 'Measure owner production against associate production and follow-up visits, then write a coverage and retention plan.',
    q6done: 'Owner and associate output, and follow-up visits, are measured, and a coverage and retention plan is written.',
    q9title: 'Compare a sale to an individual doctor, a group, and a recap on cash, equity, work term, and control.',
    q9done: 'Individual, group, and recap paths are compared on cash, equity, work term, and control.',
    q18title: 'Put collections, new patients, follow-up visits, overhead, and staff cost on one monthly page.',
    itWho: 'IT partner',
    softwareLabel: 'Which main practice software do you use?',
  },
  other: {
    goalGroup: 'Partner with a group',
    q7: 'Could the practice maintain client care and revenue if you stepped away?',
    q10: 'Have you compared a private sale, joining a group, and a recap?',
    q13: 'Align hours, services, and insurance on Google, Yelp, and your other listings, and tend recent reviews.',
    q18: 'Do you see collections, new clients, recurring visits, overhead, and staff cost at least monthly, in one place?',
    q19: 'In the last 12 months, have you reviewed privacy, checked backups, and reviewed cybersecurity?',
    q13title: 'Align hours, services, and insurance on Google, Yelp, and your other listings, and tend recent reviews.',
    q15titleLow: 'Quick win: plan upgrades, and check Windows 11 and privacy readiness.',
    q15done: 'Office computers are mostly 2 years or newer, or a replacement date is set. Windows 11 and privacy readiness are checked.',
    q19title: 'Review privacy, test backups, and note the cybersecurity steps from the last 12 months.',
    q19done: 'The privacy review, a backup test, and the cybersecurity notes are from the last 12 months.',
    ai: 'Clients and buyers now find practices through AI assistants as well as search. These answers score that path. A weak answer becomes an action. Changing your goal can move it up or down the list. It does not hide the gap.',
    tech: 'Group buyers move every practice onto their own systems. Old computers, scattered software, and unclear data can become a price cut in diligence.',
    nppes: 'Nearby providers in your field.',
    cbp: 'Number and size of offices in your field.',
    oews: 'Local pay for providers and assistants in your field.',
    qcew: 'Local job and wage trends in your field.',
    q6title: 'Measure owner production against associate production and recurring visits, then write a coverage and retention plan.',
    q6done: 'Owner and associate output, and recurring visits, are measured, and a coverage and retention plan is written.',
    q9title: 'Compare a sale to an individual provider, a group, and a recap on cash, equity, work term, and control.',
    q9done: 'Individual, group, and recap paths are compared on cash, equity, work term, and control.',
    q18title: 'Put collections, new clients, recurring visits, overhead, and staff cost on one monthly page.',
    itWho: 'IT partner',
    softwareLabel: 'Name the main software you use.',
  },
};

function softwareAnswer() {
  const kind = practiceKind();
  const typed = ((document.getElementById('practice-software-other') || {}).value || '').trim();
  if (kind === 'other') return typed;
  const select = document.getElementById('practice-software');
  const selected = select ? select.value : '';
  if (selected === 'Other') return typed || selected;
  return selected;
}

function practiceKind() {
  const select = document.getElementById('practice-kind');
  const value = select ? select.value : '';
  if (value === 'general-dentistry' || value === 'specialty-dentistry') return 'dental';
  return value && KIND_COPY[value] ? value : 'dental';
}

function applyPracticeKind(kind) {
  const copy = KIND_COPY[kind] || KIND_COPY.dental;
  const set = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  document.querySelectorAll('#goal option[value="dso"], #goal-live option[value="dso"]').forEach((option) => {
    option.textContent = copy.goalGroup;
  });
  set('q7-heading', copy.q7);
  set('q10-heading', copy.q10);
  set('q13-heading', copy.q13);
  set('q18-heading', copy.q18);
  set('q19-heading', copy.q19);
  set('ai-help', copy.ai);
  set('tech-help', copy.tech);
  set('tech-note', copy.tech);
  set('src-nppes', copy.nppes);
  set('src-cbp', copy.cbp);
  set('src-oews', copy.oews);
  set('src-qcew', copy.qcew);
  set('software-label', copy.softwareLabel);
  const otherWrap = document.getElementById('practice-kind-other-wrap');
  if (otherWrap) otherWrap.hidden = kind !== 'other';
  const select = document.getElementById('practice-software');
  const typed = document.getElementById('practice-software-other');
  if (!select || !typed) return copy;
  const previous = select.value;
  if (kind === 'other') {
    select.hidden = true;
    typed.hidden = false;
    return copy;
  }
  select.hidden = false;
  const names = SOFTWARE_LISTS[kind] || SOFTWARE_LISTS.dental;
  select.replaceChildren();
  const blank = document.createElement('option');
  blank.value = '';
  blank.textContent = 'Choose one';
  select.append(blank);
  names.forEach((name) => {
    const option = document.createElement('option');
    option.value = name;
    option.textContent = name;
    select.append(option);
  });
  if ([...select.options].some((option) => option.value === previous)) select.value = previous;
  typed.hidden = select.value !== 'Other';
  return copy;
}

function validEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function validPhone(value) {
  const digits = String(value).replace(/\D/g, '');
  return digits.length === 10 || (digits.length === 11 && digits.startsWith('1'));
}

function readContactGate() {
  const first = (document.querySelector('#gate-first') || {}).value || '';
  const last = (document.querySelector('#gate-last') || {}).value || '';
  const email = (document.querySelector('#gate-email') || {}).value || '';
  const phone = (document.querySelector('#gate-phone') || {}).value || '';
  const firstName = first.trim();
  const lastName = last.trim();
  const emailValue = email.trim();
  const phoneValue = phone.trim();
  const errors = [];
  if (!firstName) errors.push('first name');
  if (!lastName) errors.push('last name');
  if (!validEmail(emailValue)) errors.push('a valid email');
  if (!validPhone(phoneValue)) errors.push('a valid cell phone');
  return {
    ok: errors.length === 0,
    firstName,
    lastName,
    email: emailValue,
    phone: phoneValue,
    errors,
  };
}

function bandFor(score) {
  if (score < 50) return 'Establish baseline';
  if (score < 80) return 'Prepare';
  return 'Review for market';
}

function questionPoints(id, value) {
  if (value !== 0 && value !== 1 && value !== 2) return 0;
  const areaId = QUESTION_AREA[id];
  return value * SCORE_WEIGHTS[areaId] / (2 * AREA_QUESTION_COUNT[areaId]);
}

const FREE_AREA_IDS = ['financial', 'revenue', 'lease', 'team', 'systems'];
const FREE_WEIGHT_TOTAL = FREE_AREA_IDS.reduce((sum, id) => sum + SCORE_WEIGHTS[id], 0);

function cumulativePoints(scores, ownsBuilding, areaIds) {
  let total = 0;
  Object.keys(QUESTION_AREA).forEach((id) => {
    if (!areaIds.includes(QUESTION_AREA[id])) return;
    if (id === 'q5') return;
    total += questionPoints(id, scores[id]);
  });
  if (areaIds.includes('lease')) {
    if (ownsBuilding) total += SCORE_WEIGHTS.lease;
    else total += questionPoints('q5', scores.q5);
  }
  return total;
}

function readinessTone(score) {
  if (score == null) return { level: '', label: '' };
  if (score < 50) return { level: 'is-low', label: 'Not ready yet' };
  if (score < 75) return { level: 'is-mid', label: 'Getting there' };
  return { level: 'is-high', label: 'Buyer-ready' };
}

function computeReadiness(input) {
  const answers = input.answers || {};
  const labels = input.labels || {};
  const scores = {};
  let answeredCount = 0;
  Object.keys(ACTION_DEFS).forEach((id) => {
    const value = answers[id];
    if (value === 0 || value === 1 || value === 2) {
      scores[id] = value;
      answeredCount += 1;
    } else {
      scores[id] = null;
    }
  });

  const occupancy = input.occupancy || '';
  const leaseDetailApplies = occupancy === 'lease' || occupancy === 'unsure';
  const ownsBuilding = occupancy === 'own';
  const questionRequired = (id) => {
    if (OPTIONAL_QUESTIONS.has(id)) return false;
    if (id === 'q5' && !leaseDetailApplies) return false;
    return true;
  };
  const freeRequired = FREE_QUESTIONS.filter(questionRequired);
  freeRequired.push('occupancy');
  const followRequired = FOLLOW_QUESTIONS.filter(questionRequired);
  const occupancyAnswered = occupancy === 'own' || occupancy === 'lease' || occupancy === 'unsure';
  const isAnswered = (id) => (id === 'occupancy' ? occupancyAnswered : scores[id] != null);
  const freeAnswered = freeRequired.filter(isAnswered).length;
  const followAnswered = followRequired.filter(isAnswered).length;
  const softwareAnswered = Boolean(input.software);
  const requiredIds = freeRequired.concat(followRequired);
  const requiredAnswered = freeAnswered + followAnswered;
  const freeComplete = freeAnswered === freeRequired.length;
  const followComplete = followAnswered === followRequired.length && softwareAnswered;
  const areas = AREAS.map((area) => {
    const answeredHere = area.questions.filter((id) => scores[id] != null && !(id === 'q5' && !leaseDetailApplies));
    const started = answeredHere.length > 0 || (area.id === 'lease' && occupancyAnswered);
    if (area.id === 'lease' && ownsBuilding) {
      return { id: area.id, label: area.label, later: Boolean(area.later), started: true, score: 100, complete: true };
    }
    const required = area.questions.filter((id) => !OPTIONAL_QUESTIONS.has(id) && !(id === 'q5' && !leaseDetailApplies));
    const areaComplete = required.every((id) => scores[id] != null);
    if (!areaComplete) return { id: area.id, label: area.label, later: Boolean(area.later), started, score: null, complete: false };
    const values = answeredHere.map((id) => scores[id]);
    if (!values.length) return { id: area.id, label: area.label, later: Boolean(area.later), started, score: null, complete: false };
    const average = values.reduce((sum, value) => sum + value, 0) / values.length;
    return { id: area.id, label: area.label, later: Boolean(area.later), started: true, score: (average / 2) * 100, complete: true };
  });

  const complete = freeComplete && followComplete;
  const areasComplete = areas.every((area) => area.complete);
  const started = answeredCount > 0 || ownsBuilding || occupancy === 'lease' || occupancy === 'unsure';
  const freeRaw = cumulativePoints(scores, ownsBuilding, FREE_AREA_IDS);
  const fullRaw = cumulativePoints(scores, ownsBuilding, Object.keys(SCORE_WEIGHTS));
  const freeScore = started ? Math.round(freeRaw * 100 / FREE_WEIGHT_TOTAL) : null;
  const runningFull = started ? Math.round(fullRaw) : null;
  const overall = areasComplete ? runningFull : null;
  const band = areasComplete ? bandFor(runningFull) : null;

  const leaseIsWeakest = complete && leaseDetailApplies && scores.q5 != null && scores.q5 < 2 && Object.entries(scores).every(([id, value]) => id === 'q5' || value == null || scores.q5 <= value);

  const goalWeights = GOAL_WEIGHTS[input.goal] || null;
  const kindCopy = KIND_COPY[input.practiceKind] || KIND_COPY.dental;
  const weak = Object.keys(ACTION_DEFS).filter((id) => (scores[id] === 0 || scores[id] === 1) && !(id === 'q5' && !leaseDetailApplies)).map((id) => {
    const def = ACTION_DEFS[id];
    const label = labels[id] ? `You answered “${labels[id]}.”` : 'This answer is still a gap.';
    return {
      id,
      score: scores[id],
      area: def.area,
      order: def.order,
      title: scores[id] === 0 && (kindCopy[id + 'titleLow'] || def.titleLow) ? (kindCopy[id + 'titleLow'] || def.titleLow) : (kindCopy[id + 'title'] || def.title),
      why: label,
      who: def.who.replace('dental IT partner', kindCopy.itWho),
      doneWhen: kindCopy[id + 'done'] || def.doneWhen.replace('dental IT partner', kindCopy.itWho),
      windowLabel: def.windowLabel,
      estimate: def.estimate,
      days: def.days,
      hard: Boolean(def.hard),
    };
  });

  const visibleWeak = complete ? weak : weak.filter((item) => !AREAS.find((area) => area.id === item.area && area.later));
  const lease = visibleWeak.find((item) => item.id === 'q5') || null;
  const rest = visibleWeak.filter((item) => item.id !== 'q5');
  rest.sort((a, b) => {
    if (a.score !== b.score) return a.score - b.score;
    const weightA = goalWeights ? goalWeights[a.area] : 0;
    const weightB = goalWeights ? goalWeights[b.area] : 0;
    if (weightA !== weightB) return weightB - weightA;
    return a.order - b.order;
  });
  const ranked = lease ? [lease, ...rest] : rest;
  const shown = ranked.slice(0, 5);
  const alsoOpen = ranked.slice(5);

  let readiness = null;
  if (ranked.length) {
    const longest = ranked.reduce((best, item) => (item.days > best.days ? item : best), ranked[0]);
    readiness = {
      estimate: longest.estimate,
      driver: longest.title,
      windowLabel: longest.windowLabel,
    };
  }

  const techNeedsWork = ['q14', 'q15', 'q17', 'q18', 'q19'].some((id) => scores[id] === 0 || scores[id] === 1);

  return {
    answeredCount,
    requiredAnswered,
    requiredTotal: requiredIds.length,
    freeAnswered,
    freeTotal: freeRequired.length,
    followAnswered,
    followTotal: followRequired.length,
    freeComplete,
    followComplete,
    complete,
    areasComplete,
    freeScore,
    runningFull,
    techNeedsWork,
    techNote: TECH_NOTE,
    areas: areas.map((area) => ({ ...area, score: area.score == null ? null : Math.round(area.score) })),
    overall,
    band,
    leaseIsWeakest,
    occupancy,
    ownsBuilding,
    shown,
    alsoOpen,
    readiness,
  };
}

globalThis.computeReadiness = computeReadiness;

const RESUME_ID = /^sc-[0-9a-f]{16}$/;
const RESUME_KIND = new Set(['general-dentistry', 'specialty-dentistry', 'veterinary', 'chiropractic', 'medical', 'other']);
const RESUME_SITES = new Set(['1', '2', '3', '4', '5', '6plus']);
const RESUME_OCC = new Set(['own', 'lease', 'unsure']);
const RESUME_SCORE = new Set(['0', '1', '2']);
const RESUME_QUESTIONS = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9', 'q10'];

function readResume(search) {
  const params = new URLSearchParams(String(search || '').replace(/^\?/, ''));
  const id = params.get('resume');
  const packed = params.get('a');
  if (id == null && packed == null) return null;
  if (!id || !packed || !RESUME_ID.test(id)) return null;
  const parts = packed.split(',');
  if (!parts.length || parts.some((part) => part === '')) return null;
  const out = { id, kind: '', sites: '', occ: '', answers: {} };
  const seen = new Set();
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];
    const cut = part.indexOf(':');
    if (cut <= 0) return null;
    const key = part.slice(0, cut);
    const value = part.slice(cut + 1);
    if (!key || !value || seen.has(key)) return null;
    seen.add(key);
    if (key === 'kind') {
      if (!RESUME_KIND.has(value)) return null;
      out.kind = value;
    } else if (key === 'sites') {
      if (!RESUME_SITES.has(value)) return null;
      out.sites = value;
    } else if (key === 'occ') {
      if (!RESUME_OCC.has(value)) return null;
      out.occ = value;
    } else if (RESUME_QUESTIONS.indexOf(key) !== -1) {
      if (!RESUME_SCORE.has(value)) return null;
      out.answers[key] = value;
    } else return null;
  }
  return out;
}

globalThis.readResume = readResume;


const scorecard = document.querySelector('#scorecard');
if (scorecard) {
  const goal = document.querySelector('#goal');
  const goalLive = document.querySelector('#goal-live');
  const practiceState = document.querySelector('#practice-state');
  const zip = document.querySelector('#zip');
  const collections = document.querySelector('#collections');
  const ring = document.querySelector('#score-ring');
  const valueEl = document.querySelector('#score-value');
  const progress = document.querySelector('#progress-text');
  const title = document.querySelector('#result-title');
  const copy = document.querySelector('#result-copy');
  const link = document.querySelector('#result-link');
  const areaBars = document.querySelector('#area-bars');
  const actionList = document.querySelector('#action-list');
  const alsoOpen = document.querySelector('#also-open');
  const readinessCopy = document.querySelector('#readiness-copy');
  const contactGate = document.querySelector('#contact-gate');
  const gateError = document.querySelector('#gate-error');
  const resultsLock = document.querySelector('#results-lock');
  const resultsBody = document.querySelector('#results-body');
  const leaseDetail = document.querySelector('#lease-detail');
  const ownNote = document.querySelector('#own-note');
  const occupancySummary = document.querySelector('#occupancy-summary');
  const leaseLine = document.querySelector('#lease-line');
  const techNote = document.querySelector('#tech-note');
  const bandLine = document.querySelector('#band-line');

  function selectedLabel(name) {
    const checked = scorecard.querySelector(`input[name="${name}"]:checked`);
    if (!checked) return '';
    const label = scorecard.querySelector(`label[for="${checked.id}"]`);
    return label ? label.textContent.trim() : '';
  }

  function currentInput() {
    const answers = {};
    const labels = {};
    Object.keys(ACTION_DEFS).forEach((id) => {
      const checked = scorecard.querySelector(`input[name="${id}"]:checked`);
      answers[id] = checked ? Number(checked.value) : null;
      if (checked) labels[id] = selectedLabel(id);
    });
    return {
      answers,
      labels,
      goal: goal ? goal.value : '',
      state: practiceState ? practiceState.value : '',
      occupancy: (scorecard.querySelector('input[name="occupancy"]:checked') || {}).value || '',
      practiceKind: practiceKind(),
      software: softwareAnswer(),
    };
  }

  let resumeFollow = false;

  function followupOpen() {
    if (resumeFollow) return true;
    try { return sessionStorage.getItem(FOLLOW_KEY) === '1'; } catch (e) { return false; }
  }

  function openFollowup() {
    try { sessionStorage.setItem(FOLLOW_KEY, '1'); } catch (e) {}
    const prep = document.querySelector('#call-prep');
    if (prep) prep.hidden = false;
  }

  function prepQuestionLabel(name) {
    const input = scorecard.querySelector(`input[name="${name}"]`);
    const card = input && input.closest('.question-card');
    const heading = card && card.querySelector('h2');
    return heading ? heading.textContent.trim() : name;
  }

  function readPrepState() {
    const answers = {};
    PREP_QUESTIONS.forEach((name) => {
      const checked = scorecard.querySelector(`input[name="${name}"]:checked`);
      if (checked) answers[name] = { id: checked.id, value: checked.value, label: selectedLabel(name) };
    });
    const software = document.getElementById('practice-software');
    const other = document.getElementById('practice-software-other');
    const kind = document.getElementById('practice-kind');
    const kindOther = document.getElementById('practice-kind-other');
    return {
      answers,
      software: software ? software.value : '',
      softwareOther: other ? other.value : '',
      kind: kind ? kind.value : '',
      kindOther: kindOther ? kindOther.value : '',
    };
  }

  function persistPrep() {
    const state = readPrepState();
    let previous = null;
    try { previous = JSON.parse(sessionStorage.getItem(PREP_STORE) || 'null'); } catch (e) { previous = null; }
    if (previous && previous.software && !state.software) {
      const select = document.getElementById('practice-software');
      const offered = select && [...select.options].some((option) => option.value === previous.software);
      if (!offered) {
        state.software = previous.software;
        if (!state.softwareOther) state.softwareOther = previous.softwareOther || '';
        if (!state.kind) state.kind = previous.kind || '';
        if (!state.kindOther) state.kindOther = previous.kindOther || '';
      }
    }
    try { sessionStorage.setItem(PREP_STORE, JSON.stringify(state)); } catch (e) {}
  }

  function restorePrepRadio(name, saved) {
    if (!saved) return null;
    if (saved.id) {
      const byId = document.getElementById(saved.id);
      if (byId && byId.name === name) return byId;
    }
    if (saved.label) {
      const radios = scorecard.querySelectorAll(`input[name="${name}"]`);
      for (let i = 0; i < radios.length; i += 1) {
        const label = scorecard.querySelector(`label[for="${radios[i].id}"]`);
        if (label && label.textContent.trim() === saved.label) return radios[i];
      }
    }
    if (saved.value === undefined || saved.value === null || saved.value === '') return null;
    const matches = [...scorecard.querySelectorAll(`input[name="${name}"]`)].filter((radio) => radio.value === String(saved.value));
    return matches.length === 1 ? matches[0] : null;
  }

  function kindForSoftware(name) {
    const hits = Object.keys(SOFTWARE_LISTS).filter((key) => SOFTWARE_LISTS[key].indexOf(name) !== -1);
    if (hits.length !== 1) return '';
    return hits[0] === 'dental' ? 'general-dentistry' : hits[0];
  }

  function restorePrep() {
    let data = null;
    try { data = JSON.parse(sessionStorage.getItem(PREP_STORE) || 'null'); } catch (e) { data = null; }
    if (!data) return;
    const answers = data.answers || {};
    let restored = false;
    Object.keys(answers).forEach((name) => {
      const input = restorePrepRadio(name, answers[name]);
      if (input) {
        input.checked = true;
        restored = true;
      }
    });
    const kindSelect = document.getElementById('practice-kind');
    if (kindSelect && !data.kind && data.software && data.software !== 'Other') {
      const inferred = kindForSoftware(data.software);
      if (inferred) data.kind = inferred;
    }
    const kindOther = document.getElementById('practice-kind-other');
    if (kindSelect && data.kind) {
      kindSelect.value = data.kind;
      restored = true;
    }
    if (kindOther && data.kindOther) kindOther.value = data.kindOther;
    applyPracticeKind(practiceKind());
    const software = document.getElementById('practice-software');
    const other = document.getElementById('practice-software-other');
    if (software && data.software && [...software.options].some((option) => option.value === data.software)) {
      software.value = data.software;
      restored = true;
    }
    if (other && data.softwareOther) {
      other.value = data.softwareOther;
      restored = true;
    }
    if (software && other) other.hidden = practiceKind() === 'other' ? false : (software.hidden || software.value !== 'Other');
    if (restored) openFollowup();
  }

  function updatePrepProgress() {
    const progress = document.getElementById('call-prep-progress');
    if (!progress) return;
    const answered = PREP_QUESTIONS.filter((name) => scorecard.querySelector(`input[name="${name}"]:checked`)).length;
    progress.textContent = `${answered} of 8 answered`;
  }

  function updatePrepPrint() {
    const box = document.getElementById('call-prep-summary');
    if (!box) return;
    const list = box.querySelector('ul');
    if (!list) return;
    const items = [];
    PREP_QUESTIONS.forEach((name) => {
      const label = selectedLabel(name);
      if (label) items.push(`${prepQuestionLabel(name)}: ${label}`);
    });
    const softwareText = softwareAnswer();
    if (softwareText) items.push(`Main practice software: ${softwareText}`);
    list.replaceChildren();
    if (!items.length) {
      box.classList.remove('is-ready');
      return;
    }
    items.forEach((text) => {
      const li = document.createElement('li');
      li.textContent = text;
      list.append(li);
    });
    box.classList.add('is-ready');
  }

  function showCallPrepDone() {
    const done = document.getElementById('call-prep-done');
    if (done) done.hidden = false;
  }

  function saveAndOpenCalendar() {
    persistPrep();
    if (window.fpsUpdateScorecard) window.fpsUpdateScorecard();
    const opened = window.open(BOOK_URL, '_blank', 'noopener');
    if (opened) opened.opener = null;
    showCallPrepDone();
  }

  function syncGoal(source, target) {
    if (source && target && target.value !== source.value) target.value = source.value;
  }

  function addRow(dl, label, text) {
    const wrap = document.createElement('div');
    const dt = document.createElement('dt');
    dt.textContent = label;
    const dd = document.createElement('dd');
    dd.textContent = text;
    wrap.append(dt, dd);
    dl.append(wrap);
  }

  function surveyCount(model, prepOpen) {
    const answers = model.answers;
    const answeredQ = (value) => value === 0 || value === 1 || value === 2;
    const occ = model.occupancy;
    const occAnswered = occ === 'own' || occ === 'lease' || occ === 'unsure';
    let answered = [answers.q1, answers.q2, answers.q3, answers.q4, answers.q6, answers.q7, answers.q8, answers.q9, answers.q10].filter(answeredQ).length;
    if (occAnswered) answered += 1;
    if (occ === 'own' || answeredQ(answers.q5)) answered += 1;
    if (prepOpen) {
      answered += [answers.q11, answers.q12, answers.q13, answers.q14, answers.q15, answers.q17, answers.q18, answers.q19].filter(answeredQ).length;
    }
    return { answered, total: prepOpen ? 19 : 11 };
  }

  function updateLiveProgress(result, countInfo, prepOpen) {
    const count = document.querySelector('#fps-live-count');
    const score = document.querySelector('#fps-live-score');
    const bar = document.querySelector('#fps-live-bar');
    const list = document.querySelector('#fps-live-areas');
    if (!count || !score || !bar) return;
    count.textContent = `${countInfo.answered} of ${countInfo.total} answered`;
    bar.style.width = `${countInfo.total ? Math.round((countInfo.answered / countInfo.total) * 100) : 0}%`;
    const shown = prepOpen ? result.runningFull : result.freeScore;
    const number = shown == null ? '—' : String(shown);
    const tone = readinessTone(shown);
    score.innerHTML = !prepOpen
      ? `Free score <strong>${number}</strong>`
      : (result.areasComplete ? `Overall score <strong>${number}</strong>` : `Score so far <strong>${number}</strong>`);
    const ready = document.querySelector('#fps-live-ready');
    if (ready) ready.textContent = tone.label;
    bar.parentElement.classList.remove('is-low', 'is-mid', 'is-high');
    if (tone.level) bar.parentElement.classList.add(tone.level);
    if (list) list.replaceChildren();
    if (list) result.areas.forEach((area) => {
      const li = document.createElement('li');
      const name = document.createElement('span');
      name.textContent = area.label;
      const value = document.createElement('b');
      if (area.later && !prepOpen) value.textContent = 'Not scored yet';
      else if (area.complete && area.score != null) value.textContent = String(area.score);
      else if (area.started) value.textContent = 'In progress';
      else value.textContent = '—';
      li.append(name, value);
      list.append(li);
    });
  }

  function render() {
    applyPracticeKind(practiceKind());
    const model = currentInput();
    const result = computeReadiness(model);
    const prepOpen = followupOpen();
    const countInfo = surveyCount(model, prepOpen);
    const gate = readContactGate();
    progress.textContent = `${countInfo.answered} of ${countInfo.total} answered`;
    const shown = prepOpen ? result.runningFull : result.freeScore;
    const tone = readinessTone(shown);
    const scoreLabel = document.querySelector('#score-label');
    const readyLabel = document.querySelector('#score-readiness');
    const stageNote = document.querySelector('#score-stage-note');
    if (scoreLabel) scoreLabel.textContent = 'Readiness to sell';
    if (readyLabel) readyLabel.textContent = tone.label;
    if (stageNote) stageNote.hidden = !prepOpen;
    ring.classList.remove('is-low', 'is-mid', 'is-high');
    if (tone.level) ring.classList.add(tone.level);
    ring.style.setProperty('--score', shown == null ? 0 : shown);
    ring.dataset.freeScore = result.freeScore == null ? '' : String(result.freeScore);
    ring.dataset.overallScore = result.overall == null ? '' : String(result.overall);
    ring.setAttribute('aria-label', `${scoreLabel ? scoreLabel.textContent : 'Score'} ${shown == null ? 'not started' : shown}. ${tone.label}`.trim());
    valueEl.textContent = shown == null ? '—' : String(shown);

    if (gateError) {
      const showError = contactGate && contactGate.dataset.touched === 'yes' && !gate.ok;
      gateError.hidden = !showError;
      gateError.textContent = showError ? `Add ${gate.errors.join(', ')} to see your Seller Scorecard.` : '';
    }
    if (resultsLock) resultsLock.hidden = gate.ok;
    if (resultsBody) resultsBody.hidden = !gate.ok;
    if (!result.areasComplete) {
      copy.textContent = prepOpen
        ? 'Your score grows as you answer.'
        : 'Your free score grows as you answer. Book a free 20-minute call to unlock the last questions and finish the score.';
    }
    copy.classList.toggle('fps-print-omit', !result.complete);
    if (!gate.ok) {
      title.textContent = 'Add your contact details';
      link.textContent = 'Add your details';
      link.href = '#contact-gate';
    } else if (!result.freeComplete) {
      title.textContent = result.freeAnswered ? 'Your picture is taking shape' : 'Start with your goal';
      link.textContent = 'Continue the questions';
      link.href = '#setup';
    } else if (!result.complete) {
      title.textContent = 'Five areas scored';
      link.textContent = prepOpen ? 'Finish the call questions' : 'Book a free 20-minute call';
      link.href = prepOpen ? '#call-prep' : '#free-vs-paid';
    } else if (result.leaseIsWeakest) {
      title.textContent = 'Not ready to market: lease path unresolved';
      copy.textContent = `The score is ${result.overall}, in the ${result.band} band. The lease answer is still the weakest item.`;
      link.textContent = 'Review your actions';
      link.href = '#results';
    } else if (result.band === 'Establish baseline') {
      title.textContent = 'Establish baseline';
      copy.textContent = 'Start by getting the records and routines a buyer will ask for.';
      link.textContent = 'Review your actions';
      link.href = '#results';
    } else if (result.band === 'Prepare') {
      title.textContent = 'Prepare';
      copy.textContent = 'You have a base. Close the open gaps before a broad buyer process.';
      link.textContent = 'Review your actions';
      link.href = '#results';
    } else {
      title.textContent = 'Review for market';
      copy.textContent = 'These answers look ready for a market conversation. This score is not a valuation.';
      link.textContent = 'Review your actions';
      link.href = '#results';
    }

    const occupancyLabels = { own: 'Own the building', lease: 'Lease', unsure: 'Not sure' };
    if (leaseDetail) leaseDetail.hidden = result.occupancy !== 'lease' && result.occupancy !== 'unsure';
    if (result.ownsBuilding) {
      scorecard.querySelectorAll('input[name="q5"]').forEach((input) => { input.checked = false; });
    }
    if (ownNote) ownNote.hidden = !result.ownsBuilding;
    if (occupancySummary) {
      occupancySummary.hidden = !result.occupancy;
      occupancySummary.textContent = result.occupancy
        ? `Office space: ${occupancyLabels[result.occupancy] || result.occupancy}${result.ownsBuilding ? '. Owning the real estate can be sold or leased back to the buyer. A Frye Practice Sales broker can walk through those options with you.' : ''}`
        : '';
    }
    leaseLine.hidden = !result.leaseIsWeakest;
    if (techNote) {
      techNote.hidden = !result.complete || !result.techNeedsWork;
      techNote.textContent = result.techNote;
    }
    bandLine.textContent = result.areasComplete
      ? `Overall score ${result.overall} · ${result.band}`
      : (prepOpen ? 'Score so far. It grows as you answer.' : 'Free score. It grows as you answer.');

    areaBars.replaceChildren();
    result.areas.forEach((area) => {
      const row = document.createElement('div');
      row.className = 'area-row';
      const name = document.createElement('span');
      name.textContent = area.label;
      const track = document.createElement('div');
      track.className = 'area-track';
      const fill = document.createElement('span');
      if (area.score == null) {
        fill.style.width = '0%';
      } else {
        fill.style.width = `${area.score}%`;
        if (area.score < 50) fill.classList.add('is-low');
      }
      track.append(fill);
      const figure = document.createElement('strong');
      const holdLater = area.later && !result.complete;
      figure.textContent = holdLater ? 'Not scored yet' : (area.score == null ? '—' : String(area.score));
      if (holdLater) fill.style.width = '0%';
      row.append(name, track, figure);
      areaBars.append(row);
    });

    actionList.replaceChildren();
    if (!result.shown.length) {
      const empty = document.createElement('p');
      empty.textContent = result.answeredCount
        ? 'No weak answers yet. Strong answers do not create an action card.'
        : 'Actions appear when an answer is partial or missing.';
      actionList.append(empty);
    } else {
      result.shown.forEach((action) => {
        const card = document.createElement('article');
        card.className = 'action-card';
        card.dataset.actionId = action.id;
        const heading = document.createElement('h3');
        heading.textContent = action.title;
        const why = document.createElement('p');
        why.textContent = action.why;
        const dl = document.createElement('dl');
        addRow(dl, 'Who', action.who);
        addRow(dl, 'Done when', action.doneWhen);
        addRow(dl, 'Proposed window', action.windowLabel);
        card.append(heading, why, dl);
        actionList.append(card);
      });
    }

    alsoOpen.replaceChildren();
    if (result.alsoOpen.length) {
      const note = document.createElement('p');
      note.className = 'small';
      note.textContent = 'Also still open. Changing goals reorders the list. It does not remove these.';
      const list = document.createElement('ul');
      list.className = 'also-list';
      result.alsoOpen.forEach((item) => {
        const li = document.createElement('li');
        li.textContent = item.title;
        list.append(li);
      });
      alsoOpen.append(note, list);
    }

    if (!result.readiness) {
      readinessCopy.textContent = 'Estimated time to ready appears when an answer opens an action. It is a planning estimate, not a promise.';
    } else {
      const driver = result.readiness.driver.replace(/\.$/, '');
      readinessCopy.textContent = `Estimated time to ready: ${result.readiness.estimate}. Longest open item: ${driver} (${result.readiness.windowLabel}). This is a planning estimate, not a promise.`;
    }

    updateLiveProgress(result, countInfo, prepOpen);
    updatePrepProgress();
    updatePrepPrint();
    const prep = document.querySelector('#call-prep');
    if (prep) prep.hidden = !prepOpen;
    if (prepOpen && result.complete && (gate.ok || scorecard.dataset.resume === '1') && window.fpsUpdateScorecard) {
      const key = JSON.stringify({
        answers: model.answers,
        occupancy: model.occupancy,
        software: model.software,
        goal: model.goal,
      });
      if (key !== render.lastUpdateKey) {
        render.lastUpdateKey = key;
        window.fpsUpdateScorecard();
      }
    }
  }

  function onAnswer(event) {
    if (event.target === goal) syncGoal(goal, goalLive);
    const label = event.target.closest ? event.target.closest('label') : null;
    if (label && scorecard.contains(label)) {
      const input = label.htmlFor ? document.getElementById(label.htmlFor) : null;
      if (input && input.type === 'radio' && !input.checked) input.checked = true;
    }
    render();
    if (event.target && event.target.closest && event.target.closest('#call-prep')) persistPrep();
  }
  scorecard.addEventListener('change', onAnswer);
  scorecard.addEventListener('input', onAnswer);
  scorecard.addEventListener('click', (event) => {
    if (!event.target.closest || !event.target.closest('label, .option, select')) return;
    requestAnimationFrame(render);
  });
  scorecard.addEventListener('submit', (event) => event.preventDefault());
  if (goalLive) {
    goalLive.addEventListener('change', () => {
      syncGoal(goalLive, goal);
      render();
    });
  }
  if (collections) collections.addEventListener('change', render);
  if (contactGate) {
    contactGate.addEventListener('input', () => {
      contactGate.dataset.touched = 'yes';
      render();
    });
  }
  if (zip) zip.addEventListener('input', render);

  const resetButton = document.querySelector('#reset-scorecard');
  if (resetButton) {
    resetButton.addEventListener('click', () => {
      scorecard.reset();
      if (window.fpsNewScorecardId) window.fpsNewScorecardId();
      try { sessionStorage.removeItem(FOLLOW_KEY); } catch (e) {}
      try { sessionStorage.removeItem(PREP_STORE); } catch (e) {}
      const prepDone = document.getElementById('call-prep-done');
      if (prepDone) prepDone.hidden = true;
      resumeFollow = false;
      scorecard.dataset.resume = '';
      const resumeNote = document.getElementById('scorecard-resume-note');
      if (resumeNote) resumeNote.hidden = true;
      render.lastUpdateKey = '';
      if (collections) collections.value = '';
      if (goalLive && goal) goalLive.value = goal.value;
      render();
    });
  }
  const printButton = document.querySelector('#print-scorecard');
  if (printButton) printButton.addEventListener('click', () => window.print());

  document.querySelectorAll('#results a[href^="https://calendar.app.google/"], .fps-advisory-close a[href^="https://calendar.app.google/"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      openFollowup();
      render();
      const heading = document.getElementById('call-prep-heading');
      if (heading) {
        heading.scrollIntoView({ block: 'start' });
        heading.focus({ preventScroll: true });
      }
    });
  });

  const prepBook = document.getElementById('call-prep-book');
  const prepSkip = document.getElementById('call-prep-skip');
  const prepPrint = document.getElementById('call-prep-print');
  if (prepBook) prepBook.addEventListener('click', saveAndOpenCalendar);
  if (prepSkip) prepSkip.addEventListener('click', saveAndOpenCalendar);
  if (prepPrint) prepPrint.addEventListener('click', () => window.print());

  function applyResume(data) {
    const kindSelect = document.getElementById('practice-kind');
    const sitesSelect = document.getElementById('practice-sites');
    if (data.kind && kindSelect) kindSelect.value = data.kind;
    if (data.sites && sitesSelect) sitesSelect.value = data.sites;
    if (data.occ) {
      const occ = scorecard.querySelector(`input[name="occupancy"][value="${data.occ}"]`);
      if (occ) occ.checked = true;
    }
    Object.keys(data.answers).forEach((name) => {
      if (name === 'q5' && data.occ === 'own') return;
      const input = scorecard.querySelector(`input[name="${name}"][value="${data.answers[name]}"]`);
      if (input) input.checked = true;
    });
    try { sessionStorage.setItem('fpsScorecardId', data.id); } catch (e) {}
    try { sessionStorage.setItem(FOLLOW_KEY, '1'); } catch (e) {}
    resumeFollow = true;
    scorecard.dataset.resume = '1';
    const note = document.getElementById('scorecard-resume-note');
    if (note) note.hidden = false;
  }

  function firstUnansweredRemaining() {
    const names = ['q11', 'q12', 'q13', 'q14', 'q15', 'q17', 'q18', 'q19'];
    for (let i = 0; i < names.length; i += 1) {
      if (names[i] === 'q14' && !softwareAnswer()) return document.getElementById('technology-data');
      if (!scorecard.querySelector(`input[name="${names[i]}"]:checked`)) {
        const input = scorecard.querySelector(`input[name="${names[i]}"]`);
        return input ? input.closest('fieldset') : null;
      }
    }
    return document.getElementById('call-prep');
  }

  const resumeData = readResume(window.location.search);
  if (resumeData) applyResume(resumeData);
  restorePrep();

  render();
  if (resumeData) {
    const scrollToRemaining = () => {
      const target = firstUnansweredRemaining();
      if (!target) return;
      const top = target.getBoundingClientRect().top + window.scrollY - 88;
      window.scrollTo(0, Math.max(0, top));
    };
    const scheduleScroll = () => requestAnimationFrame(scrollToRemaining);
    scheduleScroll();
    window.addEventListener('load', scheduleScroll);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleScroll);
  }
  window.addEventListener('pageshow', render);
}
