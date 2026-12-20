// Control panel. Builds DOM controls bound to the params object.

import { SPECIES, VASES, PALETTES, PALETTE_NAMES, bloomCount, setBloomCount } from './generator.js';

export function buildControls(container, params, view, cb) {
  container.innerHTML = '';

  const makeRow = (labelText, valueText) => {
    const row = document.createElement('div');
    row.className = 'row';
    const label = document.createElement('label');
    const name = document.createElement('span');
    name.textContent = labelText;
    const val = document.createElement('span');
    val.className = 'val';
    val.textContent = valueText;
    label.append(name, val);
    row.append(label);
    return { row, val };
  };

  // --- per-species counts ---
  const countsWrap = document.createElement('div');
  countsWrap.className = 'counts';
  const countInputs = {};
  const countVals = {};
  for (const sp of SPECIES) {
    const { row, val } = makeRow(sp, params.counts[sp] || 0);
    const input = document.createElement('input');
    input.type = 'range'; input.min = '0'; input.max = '6'; input.step = '1';
    input.value = params.counts[sp] || 0;
    input.addEventListener('input', () => {
      params.counts[sp] = +input.value;
      val.textContent = input.value;
      syncBloomReadout();
      cb.onChange('structural');
    });
    countInputs[sp] = input; countVals[sp] = val;
    row.append(input); countsWrap.append(row);
  }
  container.append(countsWrap);

  // --- total bloom count (scales species proportionally) ---
  const { row: bloomRow, val: bloomVal } = makeRow('blooms', bloomCount(params));
  const bloomInput = document.createElement('input');
  bloomInput.type = 'range'; bloomInput.min = '1'; bloomInput.max = '24'; bloomInput.step = '1';
  bloomInput.value = bloomCount(params);
  function syncBloomReadout() {
    const total = bloomCount(params);
    bloomVal.textContent = total;
    bloomInput.value = Math.max(1, Math.min(24, total));
  }
  bloomInput.addEventListener('input', () => {
    const next = setBloomCount(params, +bloomInput.value);
    params.counts = next.counts;
    for (const sp of SPECIES) { countInputs[sp].value = params.counts[sp]; countVals[sp].textContent = params.counts[sp]; }
    bloomVal.textContent = bloomCount(params);
    cb.onChange('structural');
  });
  bloomRow.append(bloomInput); container.append(bloomRow);

  // --- cell resolution (smaller px = more, finer characters) ---
  const { row: cellRow, val: cellVal } = makeRow('cell px', view.cell);
  const cellInput = document.createElement('input');
  cellInput.type = 'range'; cellInput.min = '8'; cellInput.max = '16'; cellInput.step = '1'; cellInput.value = view.cell;
  cellInput.addEventListener('input', () => {
    view.cell = +cellInput.value;
    cellVal.textContent = cellInput.value;
    cb.onChange('view');
  });
  cellRow.append(cellInput); container.append(cellRow);

  // --- palette ---
  const palRow = makeRow('palette', '');
  palRow.val.remove();
  const palSelect = document.createElement('select');
  for (const name of PALETTE_NAMES) {
    const o = document.createElement('option'); o.value = name; o.textContent = name;
    if (name === params.palette) o.selected = true; palSelect.append(o);
  }
  palSelect.addEventListener('change', () => { params.palette = palSelect.value; cb.onChange('recolor'); });
  palRow.row.append(palSelect); container.append(palRow.row);

  // --- vase ---
  const vaseRow = makeRow('vase', '');
  vaseRow.val.remove();
  const vaseSelect = document.createElement('select');
  for (const v of VASES) {
    const o = document.createElement('option'); o.value = v; o.textContent = v;
    if (v === params.vase) o.selected = true; vaseSelect.append(o);
  }
  vaseSelect.addEventListener('change', () => { params.vase = vaseSelect.value; cb.onChange('structural'); });
  vaseRow.row.append(vaseSelect); container.append(vaseRow.row);

  // --- mono toggle ---
  const monoRow = document.createElement('div');
  monoRow.className = 'row inline';
  const monoCb = document.createElement('input');
  monoCb.type = 'checkbox'; monoCb.checked = !!params.mono; monoCb.id = 'mono';
  const monoLabel = document.createElement('label'); monoLabel.htmlFor = 'mono'; monoLabel.textContent = 'monochrome';
  monoCb.addEventListener('change', () => { params.mono = monoCb.checked; cb.onChange('render'); });
  monoRow.append(monoCb, monoLabel); container.append(monoRow);

  return { syncBloomReadout };
}
