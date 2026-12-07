const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../src/calc.js');
const FACTORS = require('../src/factors.js');

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);
const v = (id) => C.factor(id).value;

test('every mapped factor exists in the KEITI table and is positive', () => {
  const ids = new Set(FACTORS.items.map((f) => f.id));
  for (const map of Object.values(C.STREAM_FACTORS)) {
    for (const id of Object.values(map)) assert.ok(ids.has(id), id);
  }
  for (const id of Object.values(C.ITEM_FACTORS)) assert.ok(ids.has(id), id);
  for (const f of FACTORS.items) {
    assert.ok(f.value > 0, f.id);
    assert.ok(f.major && f.group && f.name && f.unit, f.id);
  }
  assert.equal(FACTORS.source.enacted, '2021-08-02');
});

test('factor values match the official table rows we spot-checked', () => {
  close(v('plastic_incin'), 3.41255403906606);
  close(v('plastic_recycle'), 0.0186);
  close(v('pet_prod'), 2.37);
  close(v('elec'), 0.4951067159084);
  close(v('food_landfill'), 0.438150319047304);
});

test('recycling plastic against an incineration baseline', () => {
  const r = C.calculate({ waste: [{ stream: 'plastic', kg: 100, route: 'recycle' }] });
  close(r.waste.actual, 100 * 0.0186);
  close(r.waste.baseline, 100 * 3.41255403906606);
  close(r.waste.reduction, 100 * (3.41255403906606 - 0.0186));
  close(r.waste.diversionRate, 1);
});

test('waste sent to the baseline route has zero reduction', () => {
  const r = C.calculate({ waste: [{ stream: 'general', kg: 250, route: 'incinerate' }] });
  close(r.waste.reduction, 0);
  close(r.footprint, 250 * v('general_incin'));
  close(r.waste.diversionRate, 0);
});

test('landfill baseline uses landfill factors', () => {
  const r = C.calculate({
    baseline: 'landfill',
    waste: [{ stream: 'paper', kg: 10, route: 'recycle' }]
  });
  close(r.waste.baseline, 10 * v('paper_landfill'));
  close(r.waste.reduction, 10 * (v('paper_landfill') - v('paper_recycle')));
});

test('cardboard falls back to waste-paper rows for incineration', () => {
  const r = C.calculate({ waste: [{ stream: 'cardboard', kg: 40, route: 'recycle' }] });
  assert.equal(r.waste.rows[0].baselineFactorId, 'paper_incin');
  assert.equal(r.waste.rows[0].factorId, 'cardboard_recycle');
});

test('reusable cups: avoided production and disposal minus washing', () => {
  const r = C.calculate({
    reuse: [{ item: 'cup_pet', count: 1000, unitWeightG: 10 }],
    washing: { electricityKwh: 20, waterM3: 0 }
  });
  const avoided = 10 * (2.37 + 3.41255403906606);
  close(r.reuse.avoided, avoided);
  close(r.reuse.washing, 20 * 0.4951067159084);
  close(r.reuse.net, avoided - 20 * 0.4951067159084);
  close(r.reduction, r.reuse.net);
  close(r.footprint, r.reuse.washing);
});

test('electricity and hauling add to the footprint only', () => {
  const r = C.calculate({
    waste: [{ stream: 'general', kg: 2000, route: 'incinerate' }],
    energy: { electricityKwh: 100 },
    transport: { km: 15 }
  });
  close(r.energy.emissions, 100 * v('elec'));
  close(r.transport.tonKm, 2 * 15);
  close(r.transport.emissions, 30 * v('truck'));
  close(r.footprint, 2000 * v('general_incin') + 100 * v('elec') + 30 * v('truck'));
  close(r.reduction, 0);
});

test('per-attendee figures only when attendees are given', () => {
  const none = C.calculate({ waste: [{ stream: 'plastic', kg: 1, route: 'recycle' }] });
  assert.equal(none.perAttendee, null);
  const some = C.calculate({
    event: { attendees: 4 },
    waste: [{ stream: 'plastic', kg: 4, route: 'incinerate' }]
  });
  close(some.perAttendee.footprint, v('plastic_incin'));
});

test('blank, negative and non-numeric quantities count as zero', () => {
  const r = C.calculate({
    waste: [
      { stream: 'plastic', kg: '', route: 'recycle' },
      { stream: 'glass', kg: -5, route: 'recycle' },
      { stream: 'paper', kg: 'abc', route: 'recycle' },
      { stream: 'metal', kg: '1,000', route: 'recycle' }
    ]
  });
  close(r.waste.totalKg, 1000);
});

test('invalid input is rejected instead of guessed', () => {
  assert.throws(() => C.calculate({ waste: [{ stream: 'wood', kg: 1 }] }), /Unknown waste stream/);
  assert.throws(() => C.calculate({ waste: [{ stream: 'general', kg: 1, route: 'recycle' }] }), /not available/);
  assert.throws(() => C.calculate({ baseline: 'export' }), /Unknown baseline/);
  assert.throws(() => C.calculate({ reuse: [{ item: 'cup_paper', count: 1, unitWeightG: 5 }] }), /Unknown single-use item/);
});

test('routesFor hides recycling for mixed general waste', () => {
  assert.deepEqual(C.routesFor('general'), ['incinerate', 'landfill']);
  assert.deepEqual(C.routesFor('plastic'), ['recycle', 'incinerate', 'landfill']);
});
