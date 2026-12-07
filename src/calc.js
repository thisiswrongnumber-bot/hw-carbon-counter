// HW Carbon Counter: calculation engine.
// Pure functions, no DOM. Runs in the browser (window.HWCarbon) and in Node (require).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./factors.js'));
  else root.HWCarbon = factory(root.HWFactors);
})(typeof self !== 'undefined' ? self : this, function (FACTORS) {
  'use strict';

  var F = {};
  FACTORS.items.forEach(function (f) { F[f.id] = f; });

  var ROUTES = ['recycle', 'incinerate', 'landfill'];
  var BASELINES = ['incinerate', 'landfill'];

  // Waste stream -> factor id for each treatment route.
  // Cardboard has no incineration or landfill row of its own in the KEITI table,
  // so it uses the waste-paper rows for those routes.
  var STREAMS = {
    plastic: { recycle: 'plastic_recycle', incinerate: 'plastic_incin', landfill: 'plastic_landfill' },
    metal: { recycle: 'metal_recycle', incinerate: 'metal_incin', landfill: 'metal_landfill' },
    paper: { recycle: 'paper_recycle', incinerate: 'paper_incin', landfill: 'paper_landfill' },
    cardboard: { recycle: 'cardboard_recycle', incinerate: 'paper_incin', landfill: 'paper_landfill' },
    glass: { recycle: 'glass_recycle', incinerate: 'glass_incin', landfill: 'glass_landfill' },
    food: { recycle: 'food_recycle', incinerate: 'food_incin', landfill: 'food_landfill' },
    general: { incinerate: 'general_incin', landfill: 'general_landfill' }
  };

  // Single-use item -> production factor of its material.
  var ITEMS = {
    cup_pet: 'pet_prod',
    cup_pp: 'pp_prod',
    cup_ps: 'ps_prod',
    bottle_pet: 'pet_prod'
  };

  // What the avoided single-use plastic would have gone through under the baseline.
  var AVOIDED_DISPOSAL = { incinerate: 'plastic_incin', landfill: 'plastic_landfill' };

  function qty(v) {
    var n = typeof v === 'string' ? Number(v.replace(/,/g, '')) : Number(v);
    return isFinite(n) && n > 0 ? n : 0;
  }

  function factor(id) {
    var f = F[id];
    if (!f) throw new Error('Unknown factor: ' + id);
    return f;
  }

  function routesFor(stream) {
    var map = STREAMS[stream];
    if (!map) throw new Error('Unknown waste stream: ' + stream);
    return ROUTES.filter(function (r) { return !!map[r]; });
  }

  function calculate(input) {
    input = input || {};
    var baseline = input.baseline || 'incinerate';
    if (BASELINES.indexOf(baseline) < 0) throw new Error('Unknown baseline: ' + baseline);

    // 1. Waste treatment: actual route vs. baseline route for the same mass.
    var wasteRows = (input.waste || []).map(function (w) {
      var map = STREAMS[w.stream];
      if (!map) throw new Error('Unknown waste stream: ' + w.stream);
      var route = w.route || baseline;
      if (!map[route]) throw new Error('Route "' + route + '" is not available for ' + w.stream);
      var kg = qty(w.kg);
      var actualF = factor(map[route]);
      var baseF = factor(map[baseline]);
      var actual = kg * actualF.value;
      var base = kg * baseF.value;
      return {
        stream: w.stream, route: route, kg: kg,
        factorId: actualF.id, factor: actualF.value,
        baselineFactorId: baseF.id, baselineFactor: baseF.value,
        actual: actual, baseline: base, reduction: base - actual
      };
    });
    var waste = {
      rows: wasteRows,
      totalKg: sum(wasteRows, 'kg'),
      recycledKg: sum(wasteRows.filter(function (r) { return r.route === 'recycle'; }), 'kg'),
      actual: sum(wasteRows, 'actual'),
      baseline: sum(wasteRows, 'baseline'),
      reduction: sum(wasteRows, 'reduction')
    };
    waste.diversionRate = waste.totalKg > 0 ? waste.recycledKg / waste.totalKg : 0;

    // 2. Single-use items replaced by reusables: avoided production + disposal,
    //    minus what washing the reusables cost (electricity, sewage).
    var disposal = factor(AVOIDED_DISPOSAL[baseline]);
    var reuseRows = (input.reuse || []).map(function (r) {
      var prodId = ITEMS[r.item];
      if (!prodId) throw new Error('Unknown single-use item: ' + r.item);
      var prod = factor(prodId);
      var count = qty(r.count);
      var grams = qty(r.unitWeightG);
      var massKg = count * grams / 1000;
      var avoided = massKg * (prod.value + disposal.value);
      return {
        item: r.item, count: count, unitWeightG: grams, massKg: massKg,
        productionFactorId: prod.id, productionFactor: prod.value,
        disposalFactorId: disposal.id, disposalFactor: disposal.value,
        avoided: avoided
      };
    });
    var wash = input.washing || {};
    var washKwh = qty(wash.electricityKwh);
    var washM3 = qty(wash.waterM3);
    var washing = washKwh * factor('elec').value + washM3 * factor('sewage').value;
    var reuse = {
      rows: reuseRows,
      avoided: sum(reuseRows, 'avoided'),
      washingKwh: washKwh,
      washingM3: washM3,
      washing: washing
    };
    reuse.net = reuse.avoided - washing;

    // 3. Event electricity.
    var kwh = qty((input.energy || {}).electricityKwh);
    var energy = { electricityKwh: kwh, emissions: kwh * factor('elec').value };

    // 4. Hauling the measured waste to treatment (truck, ton-km).
    var km = qty((input.transport || {}).km);
    var tonKm = waste.totalKg / 1000 * km;
    var transport = { km: km, tonKm: tonKm, emissions: tonKm * factor('truck').value };

    var footprint = waste.actual + washing + energy.emissions + transport.emissions;
    var reduction = waste.reduction + reuse.net;
    var attendees = qty((input.event || {}).attendees);

    return {
      baseline: baseline,
      waste: waste,
      reuse: reuse,
      energy: energy,
      transport: transport,
      footprint: footprint,
      reduction: reduction,
      attendees: attendees,
      perAttendee: attendees > 0
        ? { footprint: footprint / attendees, reduction: reduction / attendees }
        : null
    };
  }

  function sum(rows, key) {
    return rows.reduce(function (acc, r) { return acc + r[key]; }, 0);
  }

  return {
    calculate: calculate,
    routesFor: routesFor,
    factors: FACTORS,
    factor: factor,
    STREAMS: Object.keys(STREAMS),
    ITEMS: Object.keys(ITEMS),
    ROUTES: ROUTES,
    BASELINES: BASELINES,
    STREAM_FACTORS: STREAMS,
    ITEM_FACTORS: ITEMS
  };
});
