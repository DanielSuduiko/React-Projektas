import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import MainLayout from '../layout/MainLayout';
import '../styles/manage.css';

const VALID = ['users', 'games', 'achievements', 'reviews', 'notes'];

const MODEL_COLUMNS = {
  users: ['email', 'username', 'role', 'createdAt', 'actions'],
  games: ['title', 'esrbRating', 'createdAt', 'actions'],
  achievements: ['name', 'percent', 'gameId', 'createdAt', 'actions'],
  reviews: ['userId', 'gameId', 'rating', 'comment', 'createdAt', 'actions'],
  notes: ['userId', 'achievementId', 'content', 'createdAt', 'actions'],
};

const ESRB_ENUM = [
  { value: 'EARLY_CHILDHOOD', label: 'Early Childhood' },
  { value: 'EVERYONE',        label: 'Everyone' },
  { value: 'EVERYONE_10_PLUS',label: 'Everyone 10+' },
  { value: 'TEEN',            label: 'Teen' },
  { value: 'MATURE',          label: 'Mature' },
  { value: 'ADULTS_ONLY',     label: 'Adults Only' },
  { value: 'RATING_PENDING',  label: 'Rating Pending' },
];

const ESRB_OPTIONS = ESRB_ENUM;

const toLabel = (code) => ESRB_ENUM.find(o => o.value === code)?.label || code;
const toCode  = (label) => ESRB_ENUM.find(o => o.label === label)?.value || label;

const looksHuman = (v) => /[a-z]/i.test(v) || /\s/.test(v) || /\+/.test(v);
const isIsoDateTime = (s) => /\dT\d/.test(s);

function pickLabel(item, f) {
  if (!item || !f) return '';
  if (f.labelKey && item[f.labelKey]) return String(item[f.labelKey]);
  if (f.fallbackLabelKey && item[f.fallbackLabelKey]) return String(item[f.fallbackLabelKey]);
  return String(item.title || item.name || item.username || item.email || `#${item.id}`);
}

function toISODateOnly(v) {
  if (!v) return undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(v)) {
    const [a, b, y] = v.split('/');
    return `${y}-${b.padStart(2, '0')}-${a.padStart(2, '0')}`;
  }
  const d = new Date(v);
  if (!Number.isNaN(d.getTime())) {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2,'0');
    const dd = String(d.getDate()).padStart(2,'0');
    return `${yyyy}-${mm}-${dd}`;
  }
  return undefined;
}
const toISODateTimeMidnight = (v) => {
  const d = toISODateOnly(v);
  return d ? `${d}T00:00:00.000Z` : undefined;
};

async function deleteWithFallback(baseUrl, id, token) {
  let res = await fetch(`${baseUrl}/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.ok) return res;

  res = await fetch(`${baseUrl}?id=${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.ok) return res;

  res = await fetch(`${baseUrl}/${id}/delete`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.ok) return res;

  res = await fetch(`${baseUrl}/${id}`, {
    method: 'POST',
    headers: {
      'X-HTTP-Method-Override': 'DELETE',
      Authorization: `Bearer ${token}`,
    },
  });
  if (res.ok) return res;

  return fetch(`${baseUrl}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ id }),
  });
}

async function updateWithFallback(baseUrl, id, body, token) {
  let res = await fetch(`${baseUrl}/${id}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  if (res.ok) return res;

  res = await fetch(`${baseUrl}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  if (res.ok) return res;

  res = await fetch(`${baseUrl}/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  if (res.ok) return res;

  res = await fetch(`${baseUrl}/update`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ id, ...body }),
  });
  if (res.ok) return res;

  res = await fetch(`${baseUrl}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ id, ...body }),
  });
  if (res.ok) return res;

  res = await fetch(`${baseUrl}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ id, ...body }),
  });
  if (res.ok) return res;

  return fetch(`${baseUrl}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ id, ...body }),
  });
}

export function ManagePage() {
  const { model } = useParams();
  const active = VALID.includes(model) ? model : 'users';

  const token = localStorage.getItem('token');

  const [data, setData] = useState({ items: [], total: 0, take: 25, skip: 0 });
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState('');

  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [createData, setCreateData] = useState({});
  const [editData, setEditData] = useState({});
  const [createErr, setCreateErr] = useState('');
  const [editErr, setEditErr] = useState('');
  const [editingRow, setEditingRow] = useState(null);

  const [optionsByModel, setOptionsByModel] = useState({}); 
  const [refOptions, setRefOptions] = useState({});         

  const [rawgQuery, setRawgQuery] = useState('');
  const [rawgLoading, setRawgLoading] = useState(false);
  const [rawgResults, setRawgResults] = useState([]);
  const [rawgErr, setRawgErr] = useState('');

  const fields = useMemo(() => getFields(active), [active]);

  const fetchData = async (opts = {}) => {
    const take = opts.take ?? data.take ?? 25;
    const skip = opts.skip ?? data.skip ?? 0;
    setLoading(true);
    try {
      const url = new URL(`http://localhost:3001/api/admin/${active}`);
      url.searchParams.set('take', String(take));
      url.searchParams.set('skip', String(skip));
      if (q.trim()) url.searchParams.set('q', q.trim());
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      const json = await res.json();
      setData({
        items: json.items || [],
        total: json.total || 0,
        take: json.take || take,
        skip: json.skip || skip,
      });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { fetchData({ skip: 0 }); }, [active]);

  const page = Math.floor((data.skip || 0) / (data.take || 25)) + 1;
  const pages = Math.max(1, Math.ceil((data.total || 0) / (data.take || 25)));

  const tableHints = useMemo(() => {
    if (active !== 'games') return null;
    const row = data.items?.[0] || {};
    const esrbKey =
      'esrbRating' in row ? 'esrbRating' :
      'esrb' in row ? 'esrb' :
      'esrb_rating' in row ? 'esrb_rating' : 'esrbRating';
    const releaseKey =
      'releaseDate' in row ? 'releaseDate' :
      'releasedAt' in row ? 'releasedAt' :
      'release_at' in row ? 'release_at' :
      'release_date' in row ? 'release_date' : 'releaseDate';

    const esrbSample = row[esrbKey];
    const releaseSample = row[releaseKey];
    const wantsHumanEsrb = esrbSample ? looksHuman(String(esrbSample)) : true;
    const wantsDateTime  = releaseSample ? isIsoDateTime(String(releaseSample)) : false;

    return { esrbKey, releaseKey, wantsHumanEsrb, wantsDateTime };
  }, [active, data.items]);

  const columns = useMemo(() => {
    const allow = MODEL_COLUMNS[active] || [];
    const first = data.items?.[0] || {};
    const cols = allow.filter(k => k === 'actions' || k in first);
    if (cols.length === 0) {
      const rowKeys = Object.keys(first || {});
      const safe = rowKeys.filter(k =>
        ['id','email','username','role','title','name','gameId','userId','rating','percent','createdAt','updatedAt','esrb','esrb_rating'].includes(k)
      );
      return [...safe.slice(0, 6), 'actions'];
    }
    return cols;
  }, [active, data.items]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this record?')) return;
    try {
      const res = await deleteWithFallback(`http://localhost:3001/api/admin/${active}`, id, token);
      if (!res.ok) throw new Error(await res.text() || 'Delete failed');
      await fetchData({ skip: Math.max(0, (page - 1) * (data.take || 25)) });
    } catch (err) {
      console.error('Error deleting record:', err);
      alert(err.message || 'Delete failed');
    }
  };

  function parseToUTCDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T00:00:00.000Z`);
  }

  const m = String(value).match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/);
  if (m) {
    const mm = m[1].padStart(2, '0');
    const dd = m[2].padStart(2, '0');
    const yyyy = m[3];
    return new Date(`${yyyy}-${mm}-${dd}T00:00:00.000Z`);
  }

  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
}

  const openEdit = (row) => {
    setEditErr('');
    setEditingRow(row);
    if (active === 'games') {
      const relKey = tableHints?.releaseKey || 'releaseDate';
      const esKey  = tableHints?.esrbKey || 'esrbRating';
      const releaseRaw = row[relKey];
      const esrbRaw    = row[esKey];

      setEditData({
        title: row.title ?? '',
        releaseDate: (typeof releaseRaw === 'string' && releaseRaw.includes('T'))
          ? releaseRaw.split('T')[0]
          : (toISODateOnly(releaseRaw) || ''),
        esrbRating: esrbRaw ? (looksHuman(String(esrbRaw)) ? toCode(String(esrbRaw)) : String(esrbRaw)) : 'EVERYONE',
      });
    } else {
      setEditData({ ...row, password: '' }); 
    }
    setShowEdit(true);
  };
  const closeEdit = () => { setShowEdit(false); setEditErr(''); setEditData({}); setEditingRow(null); };

  const openCreate = () => {
    setCreateErr('');
    if (active !== 'games') setCreateData({});
    setShowCreate(true);
  };
  const closeCreate = () => { setShowCreate(false); setCreateErr(''); setCreateData({}); };

  const onCreateChange = (key, val, type) => {
    let v = val;
    if (type === 'number') v = val === '' ? '' : Number(val);
    else if (type === 'ref') v = val === '' ? '' : (/^\d+$/.test(val) ? Number(val) : val);
    setCreateData(prev => ({ ...prev, [key]: v }));
  };
  const onEditChange = (key, val, type) => {
    let v = val;
    if (type === 'number') v = val === '' ? '' : Number(val);
    else if (type === 'ref') v = val === '' ? '' : (/^\d+$/.test(val) ? Number(val) : val);
    setEditData(prev => ({ ...prev, [key]: v }));
  };

function toISODateString(v) {
  if (!v) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;

  const m = v.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/);
  if (m) {
    let mm = m[1].padStart(2, '0');
    let dd = m[2].padStart(2, '0');
    const yyyy = m[3];
    return `${yyyy}-${mm}-${dd}`;
  }

  const d = new Date(v);
  if (!isNaN(d.getTime())) {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }
  return null;
}

function buildGameUpdatePayload() {
  const p = {};

  if (typeof editData.title === 'string') {
    p.title = editData.title.trim();
  }

  if (editData.releaseDate !== undefined) {
    if (editData.releaseDate === '' || editData.releaseDate == null) {
      p.released = null;
    } else {
      const d = parseToUTCDate(editData.releaseDate);
      if (d) p.released = d;           
      else p.released = null;
    }
  }

  if (editData.esrbRating !== undefined) {
    p.esrbRating = editData.esrbRating || null;
  }

  return p;
}

  useEffect(() => {
    if (!showCreate || active !== 'games') return;
    const q = rawgQuery.trim();
    if (q.length < 2) { setRawgResults([]); setRawgErr(''); return; }

    const ctrl = new AbortController();
    setRawgLoading(true);
    setRawgErr('');
    (async () => {
      try {
        const url = new URL('http://localhost:3001/api/rawg/search');
        url.searchParams.set('q', q);
        url.searchParams.set('limit', '8');
        const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, signal: ctrl.signal });
        if (!res.ok) throw new Error(await res.text());
        const json = await res.json();
        setRawgResults(Array.isArray(json.items) ? json.items : []);
      } catch (e) {
        if (e.name !== 'AbortError') setRawgErr('RAWG search failed');
      } finally {
        setRawgLoading(false);
      }
    })();

    return () => ctrl.abort();
  }, [rawgQuery, showCreate, active, token]);

  const importRawgDirect = async (rawgId) => {
    try {
      const res = await fetch('http://localhost:3001/api/rawg/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id: rawgId }),
      });
      if (!res.ok) {
        const txt = await res.text().catch(() => '');
        throw new Error(txt || 'Import failed');
      }
      await fetchData({ skip: 0 });
      setRawgQuery(''); setRawgResults([]);
      setShowCreate(false);
    } catch (e) {
      console.error(e);
      setRawgErr(String(e.message || e));
    }
  };

  useEffect(() => {
    if (!token) return;
    if (!showCreate && !showEdit) return;
    if (!active) return;

    (async () => {
      try {
        const res = await fetch(`http://localhost:3001/api/options/${active}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return; 
        const json = await res.json();
        setOptionsByModel(prev => ({ ...prev, [active]: json }));
      } catch {
        /* noop */
      }
    })();
  }, [active, showCreate, showEdit, token]);

  useEffect(() => {
    if (!token) return;
    if (!showCreate && !showEdit) return;

    const firstPerRefModel = {};
    fields.forEach(f => {
      if (f?.type === 'ref' && f.refModel && !firstPerRefModel[f.refModel]) {
        firstPerRefModel[f.refModel] = f;
      }
    });

    const fetchModel = async (refModel, f) => {
      if (refOptions[refModel]) return;
      try {
        const url = new URL(`http://localhost:3001/api/admin/${refModel}`);
        url.searchParams.set('take', '200');
        url.searchParams.set('skip', '0');
        const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
        if (!res.ok) throw new Error(await res.text());
        const json = await res.json();
        const items = Array.isArray(json.items) ? json.items : [];
        const opts = items.map(it => ({ value: it.id, label: pickLabel(it, f) }));
        setRefOptions(prev => ({ ...prev, [refModel]: opts }));
      } catch (e) {
        console.error(`Failed loading ref options for ${refModel}:`, e);
        setRefOptions(prev => ({ ...prev, [refModel]: [] }));
      }
    };

    Object.entries(firstPerRefModel).forEach(([refModel, f]) => fetchModel(refModel, f));
  }, [fields, showCreate, showEdit, token, refOptions]);

  const getFieldOptions = (modelKey, f) => {
    if (!f) return [];

    if (f.type === 'ref' && f.refModel) {
      return refOptions[f.refModel] || [];
    }

    const serverOpts =
      optionsByModel[modelKey]?.fields?.[f.key]?.options ||
      optionsByModel[modelKey]?.[f.key]?.options || [];

    let opts = Array.isArray(f.options) && f.options.length ? f.options : serverOpts;

    if (modelKey === 'games' && f.key === 'esrbRating' && (!opts || !opts.length)) {
      opts = ESRB_OPTIONS;
    }
    return opts || [];
  };

  function getFields(activeKey) {
    return {
      users: [
        { key: 'email', type: 'email', required: true },
        { key: 'username', type: 'text' },
        { key: 'password', type: 'password', required: true }, 
        { key: 'role', type: 'select', options: ['USER', 'ADMIN'], required: true },
      ],
      games: [
        { key: 'title', type: 'text', required: true },
        { key: 'releaseDate', type: 'date' },
        { key: 'esrbRating', type: 'select', options: ESRB_ENUM, required: true },
      ],
      achievements: [
        { key: 'gameId', type: 'ref', refModel: 'games', labelKey: 'title', required: true },
        { key: 'name', type: 'text', required: true },
        { key: 'description', type: 'textarea' },
        { key: 'percent', type: 'number' },
      ],
      reviews: [
        { key: 'userId', type: 'ref', refModel: 'users', labelKey: 'username', fallbackLabelKey: 'email', required: true },
        { key: 'gameId', type: 'ref', refModel: 'games', labelKey: 'title', required: true },
        { key: 'rating', type: 'number', min: 1, max: 5, required: true },
        { key: 'comment', type: 'textarea' },
      ],
      notes: [
        { key: 'userId', type: 'ref', refModel: 'users', labelKey: 'username', fallbackLabelKey: 'email', required: true },
        { key: 'achievementId', type: 'ref', refModel: 'achievements', labelKey: 'name', required: true },
        { key: 'content', type: 'textarea', required: true },
      ],
    }[activeKey] || [];
  }

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreateErr('');


    if (active === 'games') {
      setCreateErr('Use the RAWG Import above.');
      return;
    }
    try {
      const payload = { ...createData };


      if (active === 'users') {
        if (typeof payload.email === 'string') payload.email = payload.email.trim();
        if (typeof payload.username === 'string') payload.username = payload.username.trim();
        if (typeof payload.password === 'string') payload.password = payload.password.trim();
      }

      const res = await fetch(`http://localhost:3001/api/admin/${active}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(await res.text() || 'Failed to create');
      await fetchData({ skip: 0 });
      closeCreate();
    } catch (err) {
      console.error(err);
      setCreateErr(err.message || 'Failed to create');
    }
  };

const handleUpdate = async (e) => {
  e.preventDefault();
  setEditErr('');
  if (!editingRow) return;

  try {
    let payload;

    if (active === 'games') {

      payload = buildGameUpdatePayload();
    } else {

      payload = {};
      fields.forEach((f) => {
        if (Object.prototype.hasOwnProperty.call(editData, f.key)) {
          let v = editData[f.key];

          if (f.type === 'number') {
            v = v === '' ? null : Number(v);
          } else if (f.type === 'ref') {
            v = v === '' ? null : (/^\d+$/.test(String(v)) ? Number(v) : v);
          }
          payload[f.key] = v;
        }
      });

      if (active === 'users' && (payload.password === '' || payload.password == null)) {
        delete payload.password;
      }
    }

    const res = await updateWithFallback(
      `http://localhost:3001/api/admin/${active}`,
      editingRow.id,
      payload,
      token
    );
    if (!res.ok) {
      const msg = (await res.text().catch(() => '')) || 'Failed to update';
      throw new Error(msg);
    }

    await fetchData({ skip: Math.max(0, (page - 1) * (data.take || 25)) });
    closeEdit();
  } catch (err) {
    console.error(err);
    setEditErr(err.message || 'Failed to update');
  }
};

  return (
    <MainLayout showTopBar title="Manage" tabs="manage">
      <div className="manage-controls">
        <button onClick={openCreate}>New</button>
        <div className="spacer" />
        <button
          onClick={() => fetchData({ skip: Math.max(0, (page - 2) * (data.take || 25)) })}
          disabled={page <= 1 || loading}
        >
          ‹ Prev
        </button>
        <span className="page-indicator">Page {page} / {pages} · {data.total} total</span>
        <button
          onClick={() => fetchData({ skip: page * (data.take || 25) })}
          disabled={page >= pages || loading}
        >
          Next ›
        </button>
      </div>

      <div className="manage-table-wrap">
        {loading ? (
          <div className="manage-empty">Loading…</div>
        ) : data.items.length === 0 ? (
          <div className="manage-empty">No {active} found.</div>
        ) : (
          <table className="manage-table">
            <thead>
              <tr>{columns.map(c => <th key={c}>{c}</th>)}</tr>
            </thead>
            <tbody>
              {data.items.map(row => (
                <tr key={row.id}>
                  {columns.map(col => (
                    <td key={col}>
                      {col === 'actions' ? (
                        <>
                          <button onClick={() => openEdit(row)}>Edit</button>
                          <button onClick={() => handleDelete(row.id)}>Delete</button>
                        </>
                      ) : (
                        col === 'esrbRating'
                          ? (row.esrbRating ?? row.esrb ?? row.esrb_rating ?? '—')
                          : formatCell(row[col], col, row)
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showCreate && active === 'games' && (
        <div className="modal-backdrop">
          <div className="modal">
            <h3>Import game from RAWG</h3>

            <div className="modal-form">
              <label className="modal-field">
                <span>Import from RAWG</span>
                <input
                  type="text"
                  placeholder="Search RAWG by title…"
                  value={rawgQuery}
                  onChange={(e) => setRawgQuery(e.target.value)}
                />
              </label>

              {rawgLoading && <div className="hint">Searching RAWG…</div>}
              {rawgErr && <div className="modal-error">{rawgErr}</div>}

              {rawgResults.length > 0 && (
                <div
                  style={{
                    marginTop: 6,
                    maxHeight: '12rem',
                    overflowY: 'auto',
                    border: '1px solid #2aa',
                    borderRadius: 6,
                    padding: 6,
                    background: 'rgba(0,0,0,0.25)',
                  }}
                >
                  {rawgResults.map((item) => (
                    <div
                      key={item.rawgId}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '6px 0',
                        borderBottom: '1px dashed rgba(255,255,255,0.1)',
                      }}
                    >
                      {item.image && (
                        <img
                          src={item.image}
                          alt=""
                          style={{ width: 48, height: 32, objectFit: 'cover', borderRadius: 4, flexShrink: 0 }}
                        />
                      )}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {item.title}
                        </div>
                        <div style={{ opacity: 0.8, fontSize: 12 }}>
                          {item.released || '—'} {item.esrbLabel ? `• ${item.esrbLabel}` : ''}
                        </div>
                      </div>
                      <button type="button" onClick={() => importRawgDirect(item.rawgId)}>Import</button>
                    </div>
                  ))}
                </div>
              )}

              <div className="modal-actions">
                <button type="button" onClick={closeCreate}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showCreate && active !== 'games' && (
        <div className="modal-backdrop">
          <div className="modal">
            <h3>Create new {active.slice(0, -1)}</h3>
            <form onSubmit={handleCreate} className="modal-form">
              {fields.map((f) => {
                const opts = getFieldOptions(active, f);
                return (
                  <label key={f.key} className="modal-field">
                    <span>{f.key}</span>

                    {f.type === 'textarea' ? (
                      <textarea
                        value={createData[f.key] ?? ''}
                        onChange={(e) => onCreateChange(f.key, e.target.value, f.type)}
                        required={!!f.required}
                        rows={4}
                      />
                    ) : (f.type === 'select' || f.type === 'ref') ? (
                      <select
                        value={createData[f.key] ?? ''}
                        onChange={(e) =>
                          onCreateChange(f.key, e.target.value, f.type === 'ref' ? 'ref' : 'select')
                        }
                        required={!!f.required}
                      >
                        <option value="">Select…</option>
                        {opts.map((opt) => {
                          const val = typeof opt === 'string' ? opt : opt.value;
                          const text = typeof opt === 'string' ? opt : opt.label;
                          return <option key={val} value={val}>{text}</option>;
                        })}
                      </select>
                    ) : (
                      <input
                        type={f.type || 'text'}
                        value={createData[f.key] ?? ''}
                        onChange={(e) => onCreateChange(f.key, e.target.value, f.type)}
                        required={!!f.required}
                      />
                    )}
                  </label>
                );
              })}

              {createErr && <div className="modal-error">{createErr}</div>}
              <div className="modal-actions">
                <button type="button" onClick={closeCreate}>Cancel</button>
                <button type="submit">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEdit && (
        <div className="modal-backdrop">
          <div className="modal">
            <h3>Edit {active.slice(0, -1)} (ID {editingRow?.id})</h3>
            <form onSubmit={handleUpdate} className="modal-form">
              {fields.map((f) => {
                const opts = getFieldOptions(active, f);
                return (
                  <label key={f.key} className="modal-field">
                    <span>{f.key}</span>

                    {f.type === 'textarea' ? (
                      <textarea
                        value={editData[f.key] ?? ''}
                        onChange={(e) => onEditChange(f.key, e.target.value, f.type)}
                        required={!!f.required}
                        rows={4}
                      />
                    ) : (f.type === 'select' || f.type === 'ref') ? (
                      <select
                        value={editData[f.key] ?? ''}
                        onChange={(e) =>
                          onEditChange(f.key, e.target.value, f.type === 'ref' ? 'ref' : 'select')
                        }
                        required={!!f.required}
                      >
                        <option value="">Select…</option>
                        {opts.map((opt) => {
                          const val = typeof opt === 'string' ? opt : opt.value;
                          const text = typeof opt === 'string' ? opt : opt.label;
                          return <option key={val} value={val}>{text}</option>;
                        })}
                      </select>
                    ) : (
                      <input
                        type={f.type || 'text'}
                        value={editData[f.key] ?? ''}
                        onChange={(e) => onEditChange(f.key, e.target.value, f.type)}
                        required={!!f.required}
                      />
                    )}
                  </label>
                );
              })}

              {editErr && <div className="modal-error">{editErr}</div>}
              <div className="modal-actions">
                <button type="button" onClick={closeEdit}>Cancel</button>
                <button type="submit">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </MainLayout>
  );
}

function formatCell(value, key, row) {
  if (key === 'gameId' && row.game?.title) return row.game.title;
  if (key === 'userId' && row.user?.username) return row.user.username;
  if (key === 'achievementId' && row.achievement?.name) return row.achievement.name;
  if (value === null || value === undefined) return '—';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (key === 'createdAt' || key === 'updatedAt') {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleString();
  }
  if (typeof value === 'object') return Array.isArray(value) ? `[${value.length}]` : `{${Object.keys(value).join(', ')}}`;
  return String(value);
}
