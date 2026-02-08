import { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Bar, Pie, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Title,
} from 'chart.js';
import { api } from '../api';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, PointElement, LineElement, Tooltip, Legend, Title);

const CHART_COLORS = [
  '#4f46e5', '#0891b2', '#16a34a', '#ca8a04', '#dc2626',
  '#9333ea', '#e11d48', '#0d9488', '#c2410c', '#4338ca',
  '#059669', '#d97706', '#7c3aed', '#db2777', '#0284c7',
];

export default function DatasetViewer() {
  const { id } = useParams();
  const [tab, setTab] = useState('table');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [sortCol, setSortCol] = useState('');
  const [sortDir, setSortDir] = useState('asc');
  const [filterCol, setFilterCol] = useState('');
  const [filterVal, setFilterVal] = useState('');

  // Chart state
  const [chartType, setChartType] = useState('bar');
  const [labelCol, setLabelCol] = useState('');
  const [valueCol, setValueCol] = useState('');
  const [chartData, setChartData] = useState(null);

  const fetchData = () => {
    setLoading(true);
    const params = { page, limit: 100 };
    if (sortCol) { params.sort = sortCol; params.dir = sortDir; }
    if (filterCol && filterVal) { params.filterCol = filterCol; params.filterVal = filterVal; }
    api.getDatasetData(id, params)
      .then(d => setData(d))
      .finally(() => setLoading(false));
  };

  useEffect(fetchData, [id, page, sortCol, sortDir]);

  // Trigger filter on button press, not every keystroke
  const applyFilter = () => {
    setPage(1);
    fetchData();
  };

  const clearFilter = () => {
    setFilterCol('');
    setFilterVal('');
    setPage(1);
    // Need to refetch after clearing — handled via useEffect dependencies
  };

  // Refetch when filter is cleared
  useEffect(() => {
    if (!filterCol && !filterVal) fetchData();
  }, [filterCol, filterVal]);

  const columns = data?.dataset?.columns || [];

  // Auto-select chart columns
  useEffect(() => {
    if (columns.length >= 2 && !labelCol) {
      setLabelCol(columns[0]);
      // Find first numeric-looking column
      const numCol = columns.find((c, i) => i > 0);
      if (numCol) setValueCol(numCol);
    }
  }, [columns]);

  const fetchChart = () => {
    if (!labelCol || !valueCol) return;
    api.getChartData(id, { labelCol, valueCol }).then(setChartData);
  };

  useEffect(fetchChart, [id, labelCol, valueCol]);

  const handleSort = (col) => {
    if (sortCol === col) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortCol(col);
      setSortDir('asc');
    }
  };

  const chartConfig = useMemo(() => {
    if (!chartData) return null;
    const colors = chartData.labels.map((_, i) => CHART_COLORS[i % CHART_COLORS.length]);
    return {
      labels: chartData.labels,
      datasets: [
        {
          label: `${chartData.valueCol} by ${chartData.labelCol}`,
          data: chartData.values,
          backgroundColor: colors,
          borderColor: chartType === 'line' ? CHART_COLORS[0] : colors,
          borderWidth: chartType === 'line' ? 2 : 1,
          tension: 0.3,
        },
      ],
    };
  }, [chartData, chartType]);

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: chartType === 'pie' },
      title: {
        display: true,
        text: chartData ? `${chartData.valueCol} by ${chartData.labelCol}` : '',
      },
    },
  };

  const ChartComponent = chartType === 'pie' ? Pie : chartType === 'line' ? Line : Bar;

  if (loading && !data) return <p>Loading dataset...</p>;
  if (!data) return <p>Dataset not found or access denied.</p>;

  return (
    <div>
      <div className="page-header">
        <div>
          <Link to="/" style={{ fontSize: 13, color: 'var(--text-muted)' }}>&larr; Back</Link>
          <h1>{data.dataset.name}</h1>
        </div>
      </div>

      <div className="tab-bar">
        <button className={tab === 'table' ? 'active' : ''} onClick={() => setTab('table')}>
          Table
        </button>
        <button className={tab === 'chart' ? 'active' : ''} onClick={() => setTab('chart')}>
          Charts
        </button>
      </div>

      {tab === 'table' && (
        <>
          {/* Filter bar */}
          <div className="filter-bar">
            <select value={filterCol} onChange={e => setFilterCol(e.target.value)}>
              <option value="">Filter by column...</option>
              {columns.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            {filterCol && (
              <>
                <input
                  placeholder={`Search in ${filterCol}...`}
                  value={filterVal}
                  onChange={e => setFilterVal(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && applyFilter()}
                />
                <button className="btn-primary" onClick={applyFilter}>Filter</button>
                <button className="btn-secondary" onClick={clearFilter}>Clear</button>
              </>
            )}
            <span style={{ marginLeft: 'auto', color: 'var(--text-muted)', fontSize: 13 }}>
              {data.pagination.totalRows.toLocaleString()} rows
            </span>
          </div>

          <div className="card" style={{ overflow: 'auto' }}>
            <table>
              <thead>
                <tr>
                  {columns.map(col => (
                    <th key={col} onClick={() => handleSort(col)}>
                      {col}
                      {sortCol === col && (sortDir === 'asc' ? ' ▲' : ' ▼')}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row, i) => (
                  <tr key={i}>
                    {columns.map(col => (
                      <td key={col}>{row[col] ?? ''}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="pagination">
            <button
              className="btn-secondary"
              disabled={page <= 1}
              onClick={() => setPage(p => p - 1)}
            >
              Previous
            </button>
            <span>
              Page {data.pagination.page} of {data.pagination.totalPages}
            </span>
            <button
              className="btn-secondary"
              disabled={page >= data.pagination.totalPages}
              onClick={() => setPage(p => p + 1)}
            >
              Next
            </button>
          </div>
        </>
      )}

      {tab === 'chart' && (
        <>
          <div className="filter-bar">
            <div className="form-group" style={{ margin: 0 }}>
              <label>Chart Type</label>
              <select value={chartType} onChange={e => setChartType(e.target.value)}>
                <option value="bar">Bar</option>
                <option value="line">Line</option>
                <option value="pie">Pie</option>
              </select>
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label>Group By (Labels)</label>
              <select value={labelCol} onChange={e => setLabelCol(e.target.value)}>
                {columns.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label>Value (Sum)</label>
              <select value={valueCol} onChange={e => setValueCol(e.target.value)}>
                {columns.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          {chartConfig ? (
            <div className="card">
              <div className="chart-container">
                <ChartComponent data={chartConfig} options={chartOptions} />
              </div>
            </div>
          ) : (
            <div className="card">
              <p style={{ color: 'var(--text-muted)' }}>Select label and value columns to generate a chart.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
