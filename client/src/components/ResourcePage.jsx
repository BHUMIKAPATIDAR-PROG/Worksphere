import { useEffect, useMemo, useState } from 'react';
import { api, qs } from '../api';
import { useAuth, useUi } from '../context';
import { Badge, Empty, ErrorBox, Icon, Modal, Pagination, PageHeader, Spinner, useDebounce } from './ui';
import { idOf, toDateInput, toDateTimeInput } from '../utils';

/* Loads select options from an API endpoint: optionsFrom = { endpoint, label(row), value?: '_id' } */
function useOptions(spec, enabled = true) {
  const [opts, setOpts] = useState(spec?.static || []);
  useEffect(() => {
    if (!spec?.endpoint || !enabled) return;
    let alive = true;
    api.get(spec.endpoint).then((r) => {
      const list = Array.isArray(r) ? r : r.data;
      if (alive) setOpts(list.map((x) => ({ value: x[spec.value || '_id'], label: spec.label(x) })));
    }).catch(() => {});
    return () => { alive = false; };
  }, [spec?.endpoint, enabled]); // eslint-disable-line
  return opts;
}

function Field({ f, value, onChange, editing }) {
  const opts = useOptions(f.optionsFrom);
  const options = f.options || opts;
  const [filter, setFilter] = useState('');
  const common = { id: `f-${f.name}`, className: 'input', required: f.required, disabled: f.readOnlyOnEdit && editing, placeholder: f.placeholder };
  let control;
  switch (f.type) {
    case 'textarea': control = <textarea {...common} rows={f.rows || 3} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />; break;
    case 'select':
      control = (
        <select {...common} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
          {!f.required && <option value="">{f.emptyLabel || '— None —'}</option>}
          {f.required && !value && <option value="">Select…</option>}
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ); break;
    case 'multiselect': {
      const sel = value || [];
      const shown = options.filter((o) => o.label.toLowerCase().includes(filter.toLowerCase()));
      control = (
        <div className="multi">
          <input className="input" placeholder={`Search… (${sel.length} selected)`} value={filter} onChange={(e) => setFilter(e.target.value)} />
          <div className="multi-list">
            {shown.map((o) => (
              <label key={o.value} className="check"><input type="checkbox" checked={sel.includes(o.value)} onChange={(e) => onChange(e.target.checked ? [...sel, o.value] : sel.filter((x) => x !== o.value))} />{o.label}</label>
            ))}
            {!shown.length && <div className="muted small pad">No matches</div>}
          </div>
        </div>
      ); break;
    }
    case 'checkbox': control = <label className="check"><input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} /> {f.checkLabel || f.label}</label>; break;
    case 'file': control = <input {...common} type="file" onChange={(e) => onChange(e.target.files[0] || null)} />; break;
    default: control = <input {...common} type={f.type || 'text'} min={f.min} max={f.max} step={f.step} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
  }
  return (
    <div className={`form-row ${f.full || ['textarea', 'multiselect', 'file'].includes(f.type) ? 'full' : ''}`}>
      {f.type !== 'checkbox' && <label htmlFor={`f-${f.name}`}>{f.label}{f.required && <span className="req"> *</span>}</label>}
      {control}
      {f.help && <div className="help">{f.help}</div>}
    </div>
  );
}

function initialValues(config, row) {
  const v = {};
  config.fields.forEach((f) => {
    if (row) {
      let x = row[f.name];
      if (f.type === 'date') x = toDateInput(x);
      else if (f.type === 'datetime') x = toDateTimeInput(x);
      else if (f.type === 'multiselect') x = (x || []).map(idOf);
      else if (Array.isArray(x)) x = x.join(', ');
      else x = idOf(x);
      v[f.name] = x ?? '';
    } else v[f.name] = f.default !== undefined ? (typeof f.default === 'function' ? f.default() : f.default) : f.type === 'multiselect' ? [] : f.type === 'checkbox' ? false : '';
  });
  return v;
}

export function FormModal({ config, row, onClose, onSaved }) {
  const ui = useUi();
  const { user } = useAuth();
  const editing = !!row;
  const fields = config.fields.filter((f) => !(f.createOnly && editing) && !(f.editOnly && !editing) && (!f.roles || f.roles.includes(user.role)));
  const [values, setValues] = useState(() => initialValues(config, row));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const set = (name, val) => setValues((v) => ({ ...v, [name]: val }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    for (const f of fields) {
      const v = values[f.name];
      if (f.required && f.type !== 'checkbox' && (v === '' || v === null || v === undefined || (Array.isArray(v) && !v.length))) return setError(`${f.label} is required`);
    }
    let payload = {};
    fields.forEach((f) => {
      let v = values[f.name];
      if (f.type === 'number' && v !== '') v = Number(v);
      if (f.type === 'datetime' && v) v = new Date(v).toISOString();
      payload[f.name] = v;
    });
    if (config.toPayload) payload = config.toPayload(payload, editing ? 'edit' : 'create', row);
    setSaving(true);
    try {
      let saved;
      const hasFile = fields.some((f) => f.type === 'file');
      if (hasFile && !editing) {
        const fd = new FormData();
        Object.entries(payload).forEach(([k, v]) => { if (v !== null && v !== undefined && v !== '') fd.append(k, v); });
        saved = await api.upload(config.endpoint, fd);
      } else if (editing) saved = await api.put(`${config.endpoint}/${row._id}`, payload);
      else saved = await api.post(config.endpoint, payload);
      ui.toast.success(`${config.singular || 'Record'} ${editing ? 'updated' : 'created'} successfully`);
      onSaved(saved, editing ? 'edit' : 'create');
    } catch (err) { setError(err.message); } finally { setSaving(false); }
  };

  return (
    <Modal title={`${editing ? 'Edit' : config.createLabel || 'New'} ${editing ? config.singular || '' : ''}`.trim()} onClose={onClose} size="modal-lg"
      footer={<><button className="btn btn-ghost" type="button" onClick={onClose}>Cancel</button><button className="btn btn-primary" form="resource-form" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create'}</button></>}>
      <form id="resource-form" onSubmit={submit} className="form-grid" noValidate>
        {fields.map((f) => <Field key={f.name} f={f} value={values[f.name]} onChange={(val) => set(f.name, val)} editing={editing} />)}
        {error && <div className="form-error full" role="alert">{error}</div>}
      </form>
    </Modal>
  );
}

function FilterSelect({ f, value, onChange }) {
  const opts = useOptions(f.optionsFrom);
  const options = f.options || opts;
  return (
    <select className="input input-sm" value={value} onChange={(e) => onChange(e.target.value)} aria-label={f.label}>
      <option value="all">{f.label}: All</option>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

/**
 * Config-driven list page: search, filters, pagination, create/edit modal, delete, row actions, export.
 * Every list is loaded from the API (server-side pagination, search and filtering).
 */
export default function ResourcePage({ config }) {
  const { user } = useAuth();
  const ui = useUi();
  const { endpoint, columns, filters = [], limit = 10, title, subtitle } = config;
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const dq = useDebounce(q);
  const [fv, setFv] = useState(() => Object.fromEntries(filters.map((f) => [f.key, f.default || 'all'])));
  const [state, setState] = useState({ rows: [], total: 0, pages: 1, loading: true, error: '' });
  const [modal, setModal] = useState(null);
  const [tick, setTick] = useState(0);
  const reload = () => setTick((t) => t + 1);

  useEffect(() => { setPage(1); }, [dq, JSON.stringify(fv)]); // eslint-disable-line
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: '' }));
    api.get(`${endpoint}${qs({ page, limit, q: dq, sort: config.sortBy ? config.sortBy(fv) : undefined, ...(config.extraParams || {}), ...fv })}`)
      .then((r) => alive && setState({ rows: r.data, total: r.total, pages: r.pages, loading: false, error: '' }))
      .catch((e) => alive && setState((s) => ({ ...s, loading: false, error: e.message })));
    return () => { alive = false; };
  }, [endpoint, page, dq, JSON.stringify(fv), tick]); // eslint-disable-line

  const canCreate = config.canCreate ? config.canCreate(user) : false;
  const canEdit = (row) => (config.canEdit ? config.canEdit(user, row) : false);
  const canDelete = (row) => (config.canDelete ? config.canDelete(user, row) : false);
  const remove = async (row) => {
    if (!(await ui.confirm(config.deleteMessage ? config.deleteMessage(row) : 'This cannot be undone.', { title: `Delete ${config.singular || 'record'}?`, danger: true, okLabel: 'Delete' }))) return;
    try { await api.del(`${endpoint}/${row._id}`); ui.toast.success(`${config.singular || 'Record'} deleted`); reload(); } catch (e) { ui.toast.error(e.message); }
  };
  const actions = useMemo(() => config.rowActions || [], [config]);
  const hasActions = actions.length || config.canEdit || config.canDelete;

  return (
    <div className={config.embedded ? '' : 'page'}>
      {config.embedded ? <div className="page-actions" style={{ justifyContent: 'flex-end', marginBottom: 12 }}>{config.headerExtra}{canCreate && <button className="btn btn-primary" onClick={() => setModal({ mode: 'create' })}><Icon name="plus" /> {config.createLabel || 'New'}</button>}</div> : <PageHeader title={title} subtitle={subtitle}>
        {config.headerExtra}
        {config.exportType && (user.role === 'admin' || user.role === 'manager') && (
          <button className="btn btn-ghost" onClick={() => api.download(`/export/${config.exportType}`, `worksphere-${config.exportType}.csv`).catch((e) => ui.toast.error(e.message))}><Icon name="download" /> Export CSV</button>
        )}
        {canCreate && <button className="btn btn-primary" onClick={() => setModal({ mode: 'create' })}><Icon name="plus" /> {config.createLabel || 'New'}</button>}
      </PageHeader>}
      {config.top}
      <div className="card">
        <div className="toolbar">
          {!config.noSearch && (
            <div className="search-box"><Icon name="search" size={16} /><input className="input" placeholder={config.searchPlaceholder || 'Search…'} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" /></div>
          )}
          {filters.map((f) => <FilterSelect key={f.key} f={f} value={fv[f.key]} onChange={(v) => setFv((s) => ({ ...s, [f.key]: v }))} />)}
          {(q || Object.values(fv).some((v) => v !== 'all')) && <button className="btn btn-sm btn-ghost" onClick={() => { setQ(''); setFv(Object.fromEntries(filters.map((f) => [f.key, 'all']))); }}>Clear</button>}
        </div>
        {state.error ? <ErrorBox message={state.error} onRetry={reload} /> : state.loading && !state.rows.length ? <Spinner /> : !state.rows.length ? (
          <Empty icon={config.emptyIcon || 'folder'} title={q || Object.values(fv).some((v) => v !== 'all') ? 'No results match your filters' : config.emptyTitle || 'Nothing here yet'} text={config.emptyText}>
            {canCreate && !q && <button className="btn btn-primary" onClick={() => setModal({ mode: 'create' })}><Icon name="plus" /> {config.createLabel || 'New'}</button>}
          </Empty>
        ) : config.renderCard ? (
          <div className="card-grid">{state.rows.map((r) => config.renderCard(r, { canEdit: canEdit(r), canDelete: canDelete(r), edit: () => setModal({ mode: 'edit', row: r }), remove: () => remove(r), reload }))}</div>
        ) : (
          <div className={`table-wrap ${state.loading ? 'is-loading' : ''}`}>
            <table className="table">
              <thead><tr>{columns.map((c) => <th key={c.label} style={c.width ? { width: c.width } : undefined}>{c.label}</th>)}{hasActions && <th className="right">Actions</th>}</tr></thead>
              <tbody>
                {state.rows.map((row) => (
                  <tr key={row._id} className={config.onRowClick ? 'row-click' : ''} onClick={config.onRowClick ? () => config.onRowClick(row) : undefined}>
                    {columns.map((c) => <td key={c.label} data-label={c.label}>{c.render ? c.render(row, { user, reload }) : row[c.key] ?? '-'}</td>)}
                    {hasActions && (
                      <td className="right nowrap" onClick={(e) => e.stopPropagation()}>
                        {actions.filter((a) => !a.show || a.show(user, row)).map((a) => (
                          <button key={a.label} className={`btn btn-sm ${a.kind || 'btn-ghost'}`} onClick={async () => { try { await a.onClick({ row, reload, ui, user }); } catch (e) { ui.toast.error(e.message); } }}>{a.label}</button>
                        ))}
                        {canEdit(row) && <button className="icon-btn" title="Edit" aria-label="Edit" onClick={() => setModal({ mode: 'edit', row })}><Icon name="edit" /></button>}
                        {canDelete(row) && <button className="icon-btn danger" title="Delete" aria-label="Delete" onClick={() => remove(row)}><Icon name="trash" /></button>}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} pages={state.pages} total={state.total} limit={limit} onPage={setPage} />
      </div>
      {modal && <FormModal config={config} row={modal.row} onClose={() => setModal(null)} onSaved={(saved, mode) => { setModal(null); config.afterSave?.(saved, mode, ui); reload(); }} />}
    </div>
  );
}
export { useOptions };
