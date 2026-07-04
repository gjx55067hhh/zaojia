async function apiGet(path) {
  const res = await fetch(path);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `请求失败(${res.status})`);
  }
  return res.json();
}

async function apiPostForm(path, formData) {
  const res = await fetch(path, { method: 'POST', body: formData });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.error || `请求失败(${res.status})`);
  }
  return body;
}

async function apiPostJson(path, data) {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.error || `请求失败(${res.status})`);
  }
  return body;
}

function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function formatMoney(n) {
  return Number(n).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// 把地区列表按 省/市 层级排列成 <option>,子地区紧跟在所属省份后面并缩进,避免省/市数据被误认为同一批数据
function buildRegionOptionsHtml(regions) {
  const roots = regions.filter((r) => !r.parent_id).sort((a, b) => a.name.localeCompare(b.name, 'zh'));
  const childrenOf = (id) => regions.filter((r) => r.parent_id === id).sort((a, b) => a.name.localeCompare(b.name, 'zh'));

  const parts = [];
  for (const root of roots) {
    parts.push(`<option value="${root.id}">${escapeHtml(root.name)}</option>`);
    for (const child of childrenOf(root.id)) {
      parts.push(`<option value="${child.id}">　└ ${escapeHtml(child.name)}</option>`);
    }
  }
  return parts.join('');
}
