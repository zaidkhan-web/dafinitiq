import { useState, useEffect } from 'react';
import Papa from 'papaparse';
import { businessDataApi } from '../api/businessData';

const SOURCES = [
  { value: 'sales', label: 'Sales', types: ['revenue', 'transactions', 'customers'] },
  { value: 'finance', label: 'Finance', types: ['revenue', 'expenses'] },
  { value: 'marketing', label: 'Marketing', types: ['adSpend', 'campaigns'] },
];

const initialForm = { source: 'sales', dataType: 'revenue', period: '', value: '' };

export default function BusinessData() {
  const [form, setForm] = useState(initialForm);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [importLoading, setImportLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const types = SOURCES.find((s) => s.value === form.source)?.types || [];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    setLoading(true);
    businessDataApi
      .list()
      .then((res) => setData(res.data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitLoading(true);
    try {
      await businessDataApi.create({
        source: form.source,
        dataType: form.dataType,
        period: form.period.trim(),
        value: Number(form.value),
      });
      setSuccess('Data added successfully');
      setForm(initialForm);
      loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleFileImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setSuccess('');
    setImportLoading(true);

    const ext = file.name.toLowerCase().split('.').pop();
    const text = await file.text();

    try {
      let items = [];
      if (ext === 'json') {
        const parsed = JSON.parse(text);
        items = Array.isArray(parsed) ? parsed : parsed.items || parsed.data || [];
      } else if (ext === 'csv') {
        const result = Papa.parse(text, { header: true });
        items = result.data.filter((r) => Object.keys(r).length > 0);
      } else {
        throw new Error('Please upload a .csv or .json file');
      }

      const mapped = items.map((row) => ({
        source: (row.source || row.Source || '').toLowerCase(),
        dataType: (row.dataType || row.data_type || row.DataType || '').toLowerCase(),
        period: String(row.period || row.Period || '').trim(),
        value: Number(row.value ?? row.Value ?? 0),
      }));

      if (mapped.length === 0) throw new Error('No valid rows found in file');
      const res = await businessDataApi.createBulk(mapped);
      setSuccess(`${res.count} record(s) imported successfully`);
      loadData();
    } catch (err) {
      setError(err.message || 'Import failed');
    } finally {
      setImportLoading(false);
      e.target.value = '';
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this record?')) return;
    try {
      await businessDataApi.delete(id);
      setSuccess('Record deleted');
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="min-w-0">
      <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mb-4 sm:mb-6">Business Data</h1>
      <p className="text-slate-600 dark:text-slate-400 mb-6 sm:mb-8 text-sm sm:text-base">
        Add your sales, finance, and marketing data manually or import from CSV/JSON. This data powers
        the AI Q&A and insights.
      </p>

      {error && (
        <div className="mb-4 p-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm">
          {error}
        </div>
      )}
      {success && (
        <div className="mb-4 p-4 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 text-sm">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 mb-8 sm:mb-10">
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 sm:p-6">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">Add Single Record</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Source</label>
              <select
                value={form.source}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    source: e.target.value,
                    dataType: SOURCES.find((s) => s.value === e.target.value)?.types[0] || '',
                  }))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              >
                {SOURCES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Data Type</label>
              <select
                value={form.dataType}
                onChange={(e) => setForm((f) => ({ ...f, dataType: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              >
                {types.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Period</label>
              <input
                type="text"
                value={form.period}
                onChange={(e) => setForm((f) => ({ ...f, period: e.target.value }))}
                placeholder="e.g. 2024-01"
                required
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-500 dark:placeholder-slate-400 focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Value</label>
              <input
                type="number"
                value={form.value}
                onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))}
                placeholder="e.g. 50000"
                required
                step="any"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-500 dark:placeholder-slate-400 focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>
            <button
              type="submit"
              disabled={submitLoading}
              className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium disabled:opacity-50"
            >
              {submitLoading ? 'Adding...' : 'Add Record'}
            </button>
          </form>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 sm:p-6">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">Import from File</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
            Upload a CSV or JSON file. Required columns: <code className="bg-slate-100 dark:bg-slate-700 px-1 rounded">source</code>,{' '}
            <code className="bg-slate-100 dark:bg-slate-700 px-1 rounded">dataType</code>,{' '}
            <code className="bg-slate-100 dark:bg-slate-700 px-1 rounded">period</code>,{' '}
            <code className="bg-slate-100 dark:bg-slate-700 px-1 rounded">value</code>
          </p>
          <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-lg cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
            <span className="text-sm text-slate-500 dark:text-slate-400 mb-1">
              {importLoading ? 'Importing...' : 'Click to upload CSV or JSON'}
            </span>
            <input
              type="file"
              accept=".csv,.json"
              onChange={handleFileImport}
              disabled={importLoading}
              className="hidden"
            />
          </label>
          <div className="mt-4 p-3 rounded bg-slate-50 dark:bg-slate-700/50 text-xs text-slate-600 dark:text-slate-400">
            <strong>CSV example:</strong> source,dataType,period,value<br />
            sales,revenue,2024-01,45000<br />
            finance,expenses,2024-01,28000
          </div>
          <div className="mt-2 p-3 rounded bg-slate-50 dark:bg-slate-700/50 text-xs text-slate-600 dark:text-slate-400">
            <strong>JSON example:</strong> [{`{ "source": "sales", "dataType": "revenue", "period": "2024-01", "value": 45000 }`}]
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden min-w-0">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 p-4 border-b border-slate-200 dark:border-slate-700">
          Your Data ({data.length} records)
        </h2>
        {loading ? (
          <div className="p-8 text-center text-slate-500 dark:text-slate-400">Loading...</div>
        ) : data.length === 0 ? (
          <div className="p-8 text-center text-slate-500 dark:text-slate-400">No data yet. Add records or import a file above.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-600">
                  <th className="text-left p-3 font-medium text-slate-700 dark:text-slate-300">Source</th>
                  <th className="text-left p-3 font-medium text-slate-700 dark:text-slate-300">Type</th>
                  <th className="text-left p-3 font-medium text-slate-700 dark:text-slate-300">Period</th>
                  <th className="text-right p-3 font-medium text-slate-700 dark:text-slate-300">Value</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody>
                {data.map((row) => (
                  <tr key={row._id} className="border-b border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50">
                    <td className="p-3 capitalize text-slate-900 dark:text-slate-100">{row.source}</td>
                    <td className="p-3 text-slate-900 dark:text-slate-100">{row.dataType}</td>
                    <td className="p-3 text-slate-900 dark:text-slate-100">{row.period}</td>
                    <td className="p-3 text-right font-medium text-slate-900 dark:text-slate-100">{Number(row.value).toLocaleString()}</td>
                    <td className="p-3">
                      <button
                        onClick={() => handleDelete(row._id)}
                        className="text-red-600 hover:text-red-700 text-xs"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
