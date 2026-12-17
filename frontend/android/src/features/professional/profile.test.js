import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildProfessionalProfileUpdatePayload,
  buildTodayDashboardSummary,
  createProfessionalProfileApi,
  validateProfessionalProfileDraft,
} from './profile.js';

test('validateProfessionalProfileDraft checks all editable profile fields', () => {
  assert.deepEqual(
    validateProfessionalProfileDraft({
      fullName: ' ',
      trade: '',
      phone: '123',
      location: '',
      experience: '',
    }),
    {
      fullName: 'Enter your full name.',
      trade: 'Enter your trade or profession.',
      phone: 'Enter a valid phone number.',
      location: 'Enter your primary service area.',
      experience: 'Enter your years of experience.',
    },
  );

  assert.deepEqual(
    validateProfessionalProfileDraft({
      fullName: 'Nimal Perera',
      trade: 'AC technician',
      phone: '+94 77 555 0186',
      location: 'Nugegoda',
      experience: '6 years',
    }),
    {},
  );
});

test('buildProfessionalProfileUpdatePayload trims fields and preserves optional category ID', () => {
  assert.deepEqual(
    buildProfessionalProfileUpdatePayload({
      fullName: ' Nimal Perera ',
      trade: ' AC technician ',
      phone: ' +94 77 555 0186 ',
      location: ' Nugegoda ',
      experience: ' 6 years ',
      serviceCategory: ' Air conditioning ',
      serviceCategoryId: ' cat-ac-repair ',
    }),
    {
      fullName: 'Nimal Perera',
      trade: 'AC technician',
      phone: '+94 77 555 0186',
      location: 'Nugegoda',
      experience: '6 years',
      serviceCategory: 'Air conditioning',
      serviceCategoryId: 'cat-ac-repair',
    },
  );
});

test('buildTodayDashboardSummary selects next active booking, sorts day events, and counts open requests', () => {
  const summary = buildTodayDashboardSummary({
    profile: {
      fullName: 'Nimal Perera',
      trade: 'AC technician',
      phone: '+94 77 555 0186',
      location: 'Nugegoda',
      experience: '6 years',
      serviceCategory: 'Air conditioning',
    },
    scheduleEvents: [
      { id: 'b2', day: 'wed', start: '14:00', kind: 'booking', status: 'confirmed', title: 'Later' },
      { id: 'b0', day: 'wed', start: '08:30', kind: 'booking', status: 'cancelled', title: 'Cancelled' },
      { id: 'b1', day: 'wed', start: '10:00', kind: 'booking', status: 'confirmed', title: 'First Active' },
      { id: 'b3', day: 'thu', start: '09:00', kind: 'booking', status: 'confirmed', title: 'Tomorrow' },
    ],
    serviceRequests: [
      { id: 'req-1', quote: null },
      { id: 'req-2', quote: { total: 3000 } },
      { id: 'req-3' },
    ],
    dayKey: 'wed',
  });

  assert.equal(summary.dayEvents.map((item) => item.id).join(','), 'b0,b1,b2');
  assert.equal(summary.nextBooking?.id, 'b1');
  assert.equal(summary.openRequestCount, 2);
  assert.equal(summary.profileComplete, true);
});

test('createProfessionalProfileApi forwards dashboard, profile, and category selection requests', async () => {
  const calls = [];
  const client = {
    get: (...args) => {
      calls.push({ method: 'get', args });
      return Promise.resolve({});
    },
    put: (...args) => {
      calls.push({ method: 'put', args });
      return Promise.resolve({});
    },
  };

  const api = createProfessionalProfileApi(client);
  await api.getDashboard({ signal: 'sig-1' });
  await api.getProfile();
  await api.updateProfile({
    fullName: ' Nimal Perera ',
    trade: 'AC technician',
    phone: '+94 77 555 0186',
    location: 'Nugegoda',
    experience: '6 years',
  });
  await api.selectPrimaryCategory({ categoryId: 'cat-ac-repair', serviceCategory: 'AC repair' });

  assert.throws(() => api.selectPrimaryCategory({ categoryId: ' ' }), TypeError);

  assert.deepEqual(calls, [
    { method: 'get', args: ['professionals/me/dashboard', { signal: 'sig-1' }] },
    { method: 'get', args: ['professionals/me', undefined] },
    {
      method: 'put',
      args: [
        'professionals/me',
        {
          fullName: 'Nimal Perera',
          trade: 'AC technician',
          phone: '+94 77 555 0186',
          location: 'Nugegoda',
          experience: '6 years',
        },
        undefined,
      ],
    },
    {
      method: 'put',
      args: [
        'professionals/me/category',
        { categoryId: 'cat-ac-repair', serviceCategory: 'AC repair' },
        undefined,
      ],
    },
  ]);
});
