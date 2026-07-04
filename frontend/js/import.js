const regionSelect = document.getElementById('regionSelect');
const importForm = document.getElementById('importForm');
const importResult = document.getElementById('importResult');
const batchesBody = document.getElementById('batchesBody');

async function loadRegions() {
  const regions = await apiGet('/api/regions');
  regionSelect.innerHTML = buildRegionOptionsHtml(regions);
}

async function loadBatches() {
  const regionId = regionSelect.value;
  if (!regionId) return;
  const batches = await apiGet(`/api/batches?region_id=${regionId}`);
  if (batches.length === 0) {
    batchesBody.innerHTML = '<tr><td colspan="6" class="text-secondary">该地区尚无导入记录</td></tr>';
    return;
  }
  batchesBody.innerHTML = batches.map((b, i) => `
    <tr class="${i === 0 ? 'table-active' : ''}">
      <td>${escapeHtml(b.period)} ${i === 0 ? '<span class="badge bg-green-lt ms-1">当前生效</span>' : ''}</td>
      <td>${escapeHtml(b.source_name)}</td>
      <td>${b.material_count}</td>
      <td>${b.labor_count}</td>
      <td>${escapeHtml(b.imported_at)}</td>
      <td>${escapeHtml(b.file_name)}</td>
    </tr>
  `).join('');
}

regionSelect.addEventListener('change', () => loadBatches().catch((err) => alert(err.message)));

importForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  importResult.innerHTML = '<div class="text-secondary">导入中...</div>';
  try {
    const formData = new FormData(importForm);
    const result = await apiPostForm('/api/import', formData);
    const warningsHtml = result.warnings && result.warnings.length
      ? `<ul class="mb-0">${result.warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join('')}</ul>`
      : '';
    importResult.innerHTML = `
      <div class="alert alert-success">
        导入成功:材料 ${result.material_count} 条,人工费 ${result.labor_count} 条。
      </div>
      ${warningsHtml ? `<div class="alert alert-warning">${warningsHtml}</div>` : ''}
    `;
    importForm.reset();
    await loadBatches();
  } catch (err) {
    importResult.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
  }
});

(async () => {
  await loadRegions();
  await loadBatches();
})().catch((err) => alert(err.message));
