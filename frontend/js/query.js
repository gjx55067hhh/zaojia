let currentTab = 'materials';
let allRegions = [];

const regionSelect = document.getElementById('regionSelect');
const categoryInput = document.getElementById('categoryInput');
const keywordInput = document.getElementById('keywordInput');
const sourceBanner = document.getElementById('sourceBanner');
const emptyState = document.getElementById('emptyState');
const tableHead = document.getElementById('tableHead');
const tableBody = document.getElementById('tableBody');

async function loadRegions() {
  allRegions = await apiGet('/api/regions');
  regionSelect.innerHTML = buildRegionOptionsHtml(allRegions);
}

function relatedRegionNames(regionId) {
  const region = allRegions.find((r) => r.id === Number(regionId));
  if (!region) return [];
  const names = [];
  if (region.parent_id) {
    const parent = allRegions.find((r) => r.id === region.parent_id);
    if (parent) names.push(parent.name);
  }
  allRegions.filter((r) => r.parent_id === region.id).forEach((r) => names.push(r.name));
  return names;
}

function renderSourceBanner(batch) {
  if (!batch) {
    sourceBanner.classList.add('d-none');
    return;
  }
  const isSample = /示例/.test(batch.source_name || '');
  sourceBanner.classList.remove('d-none');
  sourceBanner.className = `alert ${isSample ? 'alert-warning' : 'alert-info'} source-banner`;
  sourceBanner.innerHTML = `
    数据来源:<code>${escapeHtml(batch.source_name)}</code>
    &nbsp;·&nbsp;计价期:<code>${escapeHtml(batch.period)}</code>
    &nbsp;·&nbsp;导入时间:<code>${escapeHtml(batch.imported_at)}</code>
    ${isSample ? '<span class="badge bg-yellow-lt sample-badge ms-2">示例数据 · 非真实价格</span>' : ''}
  `;
}

function renderMaterials(items) {
  tableHead.innerHTML = `
    <tr><th>类别</th><th>材料名称</th><th>规格型号</th><th>单位</th><th class="text-end">单价(元)</th><th>计价月份</th></tr>
  `;
  tableBody.innerHTML = items.map((it) => `
    <tr>
      <td>${escapeHtml(it.category)}</td>
      <td>${escapeHtml(it.name)}</td>
      <td>${escapeHtml(it.spec)}</td>
      <td>${escapeHtml(it.unit)}</td>
      <td class="text-end">${formatMoney(it.price)}</td>
      <td>${escapeHtml(it.price_date)}</td>
    </tr>
  `).join('');
}

function renderLabor(items) {
  tableHead.innerHTML = `
    <tr><th>工种</th><th>单位</th><th class="text-end">单价(元)</th><th>计价月份</th></tr>
  `;
  tableBody.innerHTML = items.map((it) => `
    <tr>
      <td>${escapeHtml(it.trade_type)}</td>
      <td>${escapeHtml(it.unit)}</td>
      <td class="text-end">${formatMoney(it.price)}</td>
      <td>${escapeHtml(it.price_date)}</td>
    </tr>
  `).join('');
}

function showEmptyState(message) {
  emptyState.classList.remove('d-none');
  emptyState.textContent = message;
  tableHead.innerHTML = '';
  tableBody.innerHTML = '';
}

async function runQuery() {
  const regionId = regionSelect.value;
  if (!regionId) return;

  const category = categoryInput.value.trim();
  const keyword = keywordInput.value.trim();

  const params = new URLSearchParams({ region_id: regionId });
  if (category) params.set(currentTab === 'materials' ? 'category' : 'trade', category);
  if (currentTab === 'materials' && keyword) params.set('keyword', keyword);

  const endpoint = currentTab === 'materials' ? '/api/materials' : '/api/labor';
  const data = await apiGet(`${endpoint}?${params.toString()}`);

  renderSourceBanner(data.batch);

  if (!data.batch) {
    showEmptyState('该地区尚未导入任何数据,请前往"数据导入"页面上传Excel。');
    return;
  }

  const typeCount = currentTab === 'materials' ? data.batch.material_count : data.batch.labor_count;
  const typeLabel = currentTab === 'materials' ? '材料价格' : '人工费';

  if (data.items.length === 0) {
    if (typeCount === 0) {
      const related = relatedRegionNames(regionId);
      const hint = related.length
        ? `该地区当前生效批次是${currentTab === 'materials' ? '人工费' : '材料价格'}数据,不含${typeLabel}。可尝试切换到:${related.map(escapeHtml).join(' / ')}。`
        : `该地区当前生效批次不包含${typeLabel}数据,请前往"数据导入"页面补充。`;
      showEmptyState(hint);
    } else {
      showEmptyState(`没有匹配当前筛选条件的${typeLabel}记录(该批次共有${typeCount}条${typeLabel}),请尝试更换或清空筛选关键字。`);
    }
    return;
  }
  emptyState.classList.add('d-none');

  if (currentTab === 'materials') renderMaterials(data.items);
  else renderLabor(data.items);
}

document.getElementById('tabNav').addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-tab]');
  if (!btn) return;
  document.querySelectorAll('#tabNav .nav-link').forEach((el) => el.classList.remove('active'));
  btn.classList.add('active');
  currentTab = btn.dataset.tab;
  categoryInput.placeholder = currentTab === 'materials' ? '如: 钢材' : '如: 砌筑工';
  keywordInput.closest('.col-md-3').style.display = currentTab === 'materials' ? '' : 'none';
  runQuery().catch((err) => alert(err.message));
});

document.getElementById('searchBtn').addEventListener('click', () => {
  runQuery().catch((err) => alert(err.message));
});
regionSelect.addEventListener('change', () => runQuery().catch((err) => alert(err.message)));

(async () => {
  await loadRegions();
  await runQuery();
})().catch((err) => alert(err.message));
