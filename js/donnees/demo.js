'use strict'; // 507 · Données d'exemple (démo) (voir CARTE.md)
// ===================================================================
// DONNÉES D'EXEMPLE
// ===================================================================
// Noms tous inventés : jamais de vraie société ni de vraie personne ici (la notice montre les mêmes)
function loadDemo() {
  const y = +CURYM.slice(0,4), cm = CURYM;
  S.emps = {'Lumidore': {conv:'prod', baseH:'8', baseS:'304', rate:'', custom:{}}, 'Studio Pamplune': {conv:'prod', baseH:'8', baseS:'304', rate:'', custom:{}}, 'Télé Orvane': {conv:'tele', baseH:'9', baseS:'306', rate:'', custom:{}}, 'Canal Vestria': {conv:'tele', baseH:'10', baseS:'340', rate:'', custom:{}}, 'Solvane Productions': {conv:'prod', baseH:'8', baseS:'320', rate:'', custom:{}}, 'Les Films d\'Ambrelune': {conv:'', baseH:'8', baseS:'428', rate:'', custom:{}}};
  const mk = (emp, s, e, extra={}) => { const a = blankAct(); Object.assign(a, {emp, start: s, end: e || s, per: ymOf(s), nbul: '1', coffre: 'Mon coffre-fort'}, extra); a.docs = {bulletin: true, aem: true, ...(extra.docs || {})}; syncAuto(a); const N = nets(a); if (D(a.end) < TODAY - 20) { a.netai = sNum(r2(N.brut * .78)); a.netimp = sNum(r2(N.brut * .80)); a.netpaye = sNum(r2(N.brut * .74)); a.reglement = DS(D(a.end) + 25); } return a; };
  const acts = [];
  const emps = ['Solvane Productions', 'Studio Pamplune', 'Lumidore', 'Télé Orvane'];
  for (let k = 17; k >= 2; k--) {
    const m = ymAdd(cm, -k);
    for (let i = 0; i < 5; i++) { const d0 = 2 + i * 5; const s = m + '-' + String(d0).padStart(2, '0'); const e = DS(D(s) + (i % 3)); acts.push(mk(emps[(i + k) % 4], s, e)); }
  }
  const pm = ymAdd(cm, -1);
  acts.push(mk('Studio Pamplune', pm + '-03', pm + '-05', {heures: '24', hAuto: false}));
  acts.push(mk('Lumidore', pm + '-12', pm + '-14', {heures: '30', hAuto: false, netpaye: '', netai: '', netimp: '', docs: {bulletin: false, aem: true}}));
  acts.push(mk('Lumidore', pm + '-20', pm + '-20'));
  acts.push(mk('Télé Orvane', pm + '-24', pm + '-26'));
  acts.push(mk('Studio Pamplune', pm + '-27', pm + '-27', {nbul: '0', docs: {bulletin: true, aem: true}}));
  const disc = mk('Lumidore', cm + '-02', cm + '-25', {jours: '5', days: [2, 7, 15, 16, 25].map(d => ({date: cm + '-' + String(d).padStart(2, '0')})), docs: {bulletin: false, aem: true}, netai: '', netpaye: '', netimp: '', reglement: ''});
  syncAuto(disc); acts.push(disc);
  acts.push(mk('Les Films d\'Ambrelune', cm + '-06', cm + '-06'));
  acts.push(mk('Télé Orvane', cm + '-10', cm + '-10'));
  acts.push(mk('Canal Vestria', cm + '-18', cm + '-18'));
  for (const a of acts) { a.id = newId(); syncAuto(a); }
  S.acts = acts;
  { const z = acts.find(isPaidElsewhere), p = acts.find(a => a.emp === z.emp && a.per === z.per && a !== z), t = r2(num(p.brut) + num(z.brut)); // V25.6 un bulletin pour deux contrats : ses totaux, puis la part de chacun
    Object.assign(p, {heuresb: sNum(r2(num(p.heures) + num(z.heures))), brutb: sNum(t), netai: sNum(r2(t * .78)), netimp: sNum(r2(t * .8)), netpaye: sNum(r2(t * .74))}); bulDonne(p, [z]); }
  const deb = ymAdd(cm, -5) + '-01';
  S.rights = [{id: newId('r'), debut: deb, fct: '', cat: 'technicien', ajn: '58,40', sr: '', nh: '', csg: 'plein', wait: 'oui', fcp: '24', fsal: '31', fspe: '', alsace: ''}];
  S.rights[0].fct = DS(D(ymAdd(cm, 1) + '-01') - 1 - 365);
  S.taux = [{id: newId('t'), d: (y - 1) + '-09-01', t: '14,6', tr: 'oui'}];
  S.p.prenom = S.p.prenom || 'Camille';
  S.pay[tileKey(pm, 'Studio Pamplune', null)] = {recv: true, amts: [sNum(nets(acts[acts.length - 9]).netpaye)]};
}
