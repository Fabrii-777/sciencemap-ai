import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateExpeditionPlan,
  calculateHaversineDistanceKm,
  filterCenters,
  validateCenterInput,
} from './catalogLogic';
import { INITIAL_SCIENCE_CENTERS } from '../data/seedCenters';

test('filterCenters filters by activityType (including sub-activities) and costMode', () => {
  const observingCenters = filterCenters(INITIAL_SCIENCE_CENTERS, {
    activityType: 'Observación Astronómica',
    costMode: 'all',
  });
  assert.ok(
    observingCenters.length >= 4,
    'At least 4 centers offer astronomical observation'
  );

  const freeCenters = filterCenters(INITIAL_SCIENCE_CENTERS, {
    costMode: 'free',
  });
  assert.equal(freeCenters.length, 2);
  assert.ok(freeCenters.every((c) => c.cost === 0));

  const combined = filterCenters(INITIAL_SCIENCE_CENTERS, {
    activityType: 'Radioastronomía',
    costMode: 'free',
  });
  assert.equal(combined.length, 1);
  assert.equal(combined[0].id, 'center-alma-chajnantor');
});

test('validateCenterInput catches invalid coordinates and empty required fields', () => {
  const invalidResult = validateCenterInput({
    name: 'AB',
    address: '',
    city: 'BA',
    country: 'AR',
    contact: '123',
    latitude: 105,
    longitude: -200,
    cost: -5,
  });

  assert.equal(invalidResult.valid, false);
  assert.ok(invalidResult.errors.name);
  assert.ok(invalidResult.errors.address);
  assert.ok(invalidResult.errors.contact);
  assert.ok(invalidResult.errors.latitude);
  assert.ok(invalidResult.errors.longitude);
  assert.ok(invalidResult.errors.cost);

  const validResult = validateCenterInput({
    name: 'Observatorio Astronómico de Córdoba',
    address: 'Laprida 854, X5000 Córdoba, Argentina',
    city: 'Córdoba',
    country: 'Argentina',
    contact: '+54 351 433-1064 · oac.unc.edu.ar',
    latitude: -31.4165,
    longitude: -64.1986,
    activityType: 'Observación Astronómica',
    cost: 0,
  });

  assert.equal(validResult.valid, true);
  assert.equal(Object.keys(validResult.errors).length, 0);
});

test('calculateHaversineDistanceKm calculates geodesic distance accurately', () => {
  // Distancia entre Paranal (-24.6272, -70.4042) y ALMA (-23.029, -67.755) ~ 323 km
  const dist = calculateHaversineDistanceKm(-24.6272, -70.4042, -23.029, -67.755);
  assert.ok(dist > 300 && dist < 350, `Expected ~323km, got ${dist}km`);
});

test('calculateExpeditionPlan calculates multi-center budget, route distance, and schedules', () => {
  const selected = [
    INITIAL_SCIENCE_CENTERS[0], // Galileo Galilei ($5 general, $2.5 student)
    INITIAL_SCIENCE_CENTERS[1], // Paranal ($0 free)
  ];

  const plan = calculateExpeditionPlan(selected, {
    adults: 2,
    students: 2,
    children: 0,
    seniors: 1,
    includeGuidedObserving: false,
    preferredDay: 'Fin de Semana',
  });

  assert.equal(plan.totalVisitors, 5);
  // Galileo: 2 * 5 + 2 * 2.5 + 1 * 0 = 15 USD. Paranal: 0 USD. Total = 15 USD
  assert.equal(plan.totalCostUSD, 15);
  assert.equal(plan.averageCostPerPersonUSD, 3);
  assert.ok(plan.totalRouteDistanceKm > 1000);
  assert.ok(plan.totalDurationHours >= 3);
  assert.equal(plan.centerBreakdowns.length, 2);
  assert.equal(plan.centerBreakdowns[0].availableOnPreferredDay, true);
  assert.equal(plan.centerBreakdowns[1].availableOnPreferredDay, true);
});
