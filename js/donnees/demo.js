'use strict'; // 507 · Données d'exemple (démo) (voir CARTE.md)
// ===================================================================
// DONNÉES D'EXEMPLE
// ===================================================================
function loadDemo() {
  const y = +CURYM.slice(0,4), cm = CURYM;
  S.emps = {'AMP Visual': {conv:'prod', baseH:'8', baseS:'304', rate:'', custom:{}}, 'H2O': {conv:'prod', baseH:'8', baseS:'304', rate:'', custom:{}}, 'M6': {conv:'tele', baseH:'9', baseS:'306', rate:'', custom:{}}, 'TF1': {conv:'tele', baseH:'10', baseS:'340', rate:'', custom:{}}, 'Endemol': {conv:'prod', baseH:'8', baseS:'320', rate:'', custom:{}}, 'Pendant ce temps là': {conv:'', baseH:'8', baseS:'428', rate:'', custom:{}}};
  const mk = (emp, s, e, extra={}) => { const a = blankAct(); Object.assign(a, {emp, start: s, end: e || s, per: ymOf(s), nbul: '1', coffre: 'Digiposte'}, extra); a.docs = {bulletin: true, aem: true, ...(extra.docs || {})}; syncAuto(a); const N = nets(a); if (D(a.end) < TODAY - 20) { a.netai = sNum(r2(N.brut * .78)); a.netimp = sNum(r2(N.brut * .80)); a.netpaye = sNum(r2(N.brut * .74)); a.reglement = DS(D(a.end) + 25); } return a; };
  const acts = [];
  const emps = ['Endemol', 'H2O', 'AMP Visual', 'M6'];
  for (let k = 17; k >= 2; k--) {
    const m = ymAdd(cm, -k);
    for (let i = 0; i < 5; i++) { const d0 = 2 + i * 5; const s = m + '-' + String(d0).padStart(2, '0'); const e = DS(D(s) + (i % 3)); acts.push(mk(emps[(i + k) % 4], s, e)); }
  }
  const pm = ymAdd(cm, -1);
  acts.push(mk('H2O', pm + '-03', pm + '-05', {heures: '24', hAuto: false}));
  acts.push(mk('AMP Visual', pm + '-12', pm + '-14', {heures: '30', hAuto: false, netpaye: '', netai: '', netimp: '', docs: {bulletin: false, aem: true}}));
  acts.push(mk('AMP Visual', pm + '-20', pm + '-20'));
  acts.push(mk('M6', pm + '-24', pm + '-26'));
  acts.push(mk('H2O', pm + '-27', pm + '-27', {nbul: '0', docs: {bulletin: true, aem: true}}));
  const disc = mk('AMP Visual', cm + '-02', cm + '-25', {jours: '5', days: [2, 7, 15, 16, 25].map(d => ({date: cm + '-' + String(d).padStart(2, '0')})), docs: {bulletin: false, aem: true}, netai: '', netpaye: '', netimp: '', reglement: ''});
  syncAuto(disc); acts.push(disc);
  acts.push(mk('Pendant ce temps là', cm + '-06', cm + '-06'));
  acts.push(mk('M6', cm + '-10', cm + '-10'));
  acts.push(mk('TF1', cm + '-18', cm + '-18'));
  for (const a of acts) { a.id = newId(); syncAuto(a); }
  S.acts = acts;
  const deb = ymAdd(cm, -5) + '-01';
  S.rights = [{id: newId('r'), debut: deb, fct: '', cat: 'technicien', ajn: '62,62', sr: '', nh: '', csg: 'plein', wait: 'oui', fcp: '24', fsal: '31', fspe: '', alsace: ''}];
  S.rights[0].fct = DS(D(ymAdd(cm, 1) + '-01') - 1 - 365);
  S.taux = [{id: newId('t'), d: (y - 1) + '-09-01', t: '14,6', tr: 'oui'}];
  S.p.prenom = S.p.prenom || 'Anthony';
  S.pay[tileKey(pm, 'H2O', null)] = {recv: true, amts: [sNum(nets(acts[acts.length - 9]).netpaye)]};
}
