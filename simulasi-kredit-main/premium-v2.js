(() => {
  'use strict';

  // Present the results already produced by the calculator. Keep the legacy
  // elements as the source for formatted amounts and the A4/csv workflow.
  const element = (id) => document.getElementById(id);
  const getText = (id) => element(id)?.textContent.trim() || '—';
  const writeText = (id, value) => {
    const node = element(id);
    if (node && node.textContent !== value) node.textContent = value;
  };
  const setState = (id, value) => {
    const state = element(id).dataset;
    if (state.state !== value) state.state = value;
  };
  const enableScreenExtras = () => document.body.classList.add('v2-core');
  const currencyFields = [
    'salary', 'principal', 'admin', 'ajkOtherPremium', 'firePremium', 'payoff', 'blockedFunds',
    'notaryFee', 'appraisalFee', 'stampFee', 'otherFee'
  ];
  const currencyPreviews = new Map();
  const integer = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
  const percent = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 });
  const percentText = (value) => `${percent.format(value)}%`;

  function renderMoneyInputs() {
    enableScreenExtras();
    for (const id of currencyFields) {
      const input = element(id);
      const label = input?.labels?.[0];
      if (!label) continue;
      let preview = currencyPreviews.get(id);
      if (!preview) {
        preview = document.createElement('span');
        preview.className = 'v2-money-preview';
        preview.setAttribute('aria-hidden', 'true');
        label.appendChild(preview);
        currencyPreviews.set(id, preview);
      }
      const amount = input.valueAsNumber;
      const visible = Number.isFinite(amount) && (id === 'salary' || id === 'principal' || amount !== 0);
      preview.hidden = !visible;
      if (visible) {
        const text = `Rp ${integer.format(amount)}`;
        if (preview.textContent !== text) preview.textContent = text;
      }
    }
  }

  function render({x, result, idirUsed, exceedsIdir, remainingRisk, share}) {
    renderMoneyInputs();
    const policy = result.policy;
    const hasIdirLimit = element('idir').value !== '';
    const inputExceedsProduct = hasIdirLimit && x.idir > policy.maxIdir;

    for (const [target, source] of [
      ['v2Principal', 'facPrincipal'], ['v2Product', 'productSummary'], ['v2Tenor', 'facTenor'],
      ['v2Payment', 'payment'], ['v2Eir', 'eir'], ['v2Flat', 'flat'], ['v2FlatLabel', 'flatLabel'],
      ['v2Idir', 'usedIdir'], ['v2FacilityProduct', 'productSummary'], ['v2FacilityStart', 'facStart'],
      ['v2FacilityEnd', 'end'], ['v2FacilityTenor', 'facTenor'], ['v2FacilityBirth', 'facBirth'],
      ['v2FacilitySalary', 'facSalary'], ['v2Policy', 'policySummary']
    ]) writeText(target, getText(source));

    const rateBasis = x.mode === 'flat' ? 'flat / bulan' : 'EIR / tahun';
    writeText('v2Interest', `${percentText(x.interest)} ${rateBasis}`);

    writeText('v2IdirInput', hasIdirLimit ? percentText(x.idir) : 'Belum diisi');
    writeText('v2IdirPolicyMax', percentText(policy.maxIdir));
    setState('v2IdirCard', inputExceedsProduct || (hasIdirLimit && exceedsIdir) ? 'risk'
      : idirUsed === null || !hasIdirLimit ? 'unavailable' : 'ok');
    const idirStatus = inputExceedsProduct ? 'Batas input melebihi ketentuan produk.'
      : idirUsed === null ? 'Isi THP untuk menghitung rasio.'
      : !hasIdirLimit ? 'Isi batas IDIR untuk membandingkan rasio.'
      : exceedsIdir ? 'Perlu evaluasi. Rasio melampaui batas IDIR.'
      : 'Dalam batas IDIR yang diinput dan batas produk.';
    writeText('v2IdirStatus', idirStatus);

    setState('v2SalaryCard', idirUsed === null ? 'unavailable' : ({critical:'risk', caution:'watch', normal:'ok'})[remainingRisk]);
    writeText('v2SalaryRemaining', idirUsed === null ? '—' : getText('remaining'));
    writeText('v2SalaryStatus', idirUsed === null ? 'Isi THP untuk menghitung sisa gaji.'
      : remainingRisk === 'critical' ? 'Perlu evaluasi. Ruang sisa gaji sangat terbatas.'
      : remainingRisk === 'caution' ? 'Perlu perhatian. Periksa biaya hidup dan kewajiban lain.'
      : 'Sisa THP lebih longgar.');
    const maturityAge = element('ageRow').hidden ? 'Belum tersedia' : getText('age');
    writeText('v2FacilityAge', maturityAge);
    writeText('v2NetAge', maturityAge);
    setState('v2Policy', policy.messages.length ? 'risk' : policy.needsBirth ? 'watch' : 'ok');

    const net = element('net');
    const netState = result.net === null ? 'unavailable' : result.net < 0 ? 'risk' : 'available';
    const netNote = netState === 'unavailable' ? result.insurance.message
      : netState === 'risk' ? 'Potongan melebihi plafon kredit.' : 'Setelah seluruh potongan';
    if (net.dataset.v2NetState !== netState) net.dataset.v2NetState = netState;
    setState('v2NetCard', netState);
    writeText('v2NetAmount', getText('net'));
    writeText('v2NetNote', netNote);
    writeText('v2NetHint', netNote);
    element('v2NetHint').hidden = false;

    const principalShare = Math.round(share);
    const interestShare = 100 - principalShare;
    writeText('v2PrincipalPercent', `${principalShare}%`);
    writeText('v2InterestPercent', `${interestShare}%`);
    element('v2PrincipalPercent').hidden = false;
    element('v2InterestPercent').hidden = false;
    element('v2Dashboard').hidden = false;
  }

  window.SIM_V2 = {render, renderMoneyInputs};
})();
