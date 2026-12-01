import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bell,
  BarChart3,
  Box,
  Cpu,
  Gauge,
  Home,
  Package,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Thermometer,
  Zap,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

const navItems = [
  { label: 'Dashboard', icon: Home, target: 'dashboard' },
  { label: 'Machines', icon: Cpu, target: 'machines' },
  { label: 'Live Sensors', icon: Activity, target: 'live-sensors' },
  { label: 'Alerts', icon: Bell, target: 'alerts' },
  { label: 'Quality Inspection', icon: ShieldCheck, target: 'quality-inspection' },
  { label: 'Robotics', icon: Box, target: 'robotics' },
  { label: 'Analytics', icon: BarChart3, target: 'analytics' },
  { label: 'Settings', icon: Settings, target: 'settings' },
];

const machineImages = [
  'https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1565610222536-ef125c59da2b?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=900&q=80',
];

function formatTimestamp(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

function getMachineStatusLabel(status) {
  if (!status) return 'Running';
  const normalized = status.toLowerCase();
  if (normalized === 'idle') return 'Idle';
  if (normalized === 'maintenance') return 'Maintenance';
  if (normalized === 'offline') return 'Offline';
  if (normalized === 'warning') return 'Warning';
  return 'Running';
}

function getMachineStatusClass(status) {
  if (!status) return 'running';
  const normalized = status.toLowerCase();
  if (normalized === 'idle') return 'idle';
  if (normalized === 'maintenance' || normalized === 'offline') return 'warning';
  return 'running';
}

function formatChartTime(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function SummaryMetric({ label, value, icon: Icon }) {
  return (
    <div className="summary-card">
      <div className="summary-icon-wrap">
        <Icon size={18} />
      </div>
      <div className="summary-body">
        <div className="summary-label">{label}</div>
        <div className="summary-value">{value}</div>
      </div>
    </div>
  );
}

export default function App() {
  const [machines, setMachines] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMachineId, setSelectedMachineId] = useState(null);
  const [machineSearch, setMachineSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [acknowledgingIds, setAcknowledgingIds] = useState(() => new Set());
  const [activeSection, setActiveSection] = useState('dashboard');
  const [installPrompt, setInstallPrompt] = useState(null);
  const [installMessage, setInstallMessage] = useState('');
  const [readingForm, setReadingForm] = useState({
    machine_id: '',
    temperature: '50',
    vibration: '0.4',
    humidity: '45',
    status: 'running',
  });
  const [submittingReading, setSubmittingReading] = useState(false);
  const [formMessage, setFormMessage] = useState('');
  const [error, setError] = useState('');

  const fetchDashboardData = useCallback(async () => {
    try {
      const [machinesResponse, alertsResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/api/machines`),
        fetch(`${API_BASE_URL}/api/alerts?limit=20`),
      ]);

      if (!machinesResponse.ok || !alertsResponse.ok) {
        throw new Error('Failed to load data from the API');
      }

      const machineData = await machinesResponse.json();
      const alertData = await alertsResponse.json();
      setMachines(machineData);
      setAlerts(alertData);
      setError('');
    } catch (fetchError) {
      setError(fetchError instanceof TypeError
        ? 'Cannot reach the API. Start the app with START-APP.bat and check that the backend is running.'
        : fetchError.message || 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
    const intervalId = window.setInterval(fetchDashboardData, 8000);
    return () => window.clearInterval(intervalId);
  }, [fetchDashboardData]);

  useEffect(() => {
    const handleInstallPrompt = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    const handleInstalled = () => {
      setInstallPrompt(null);
      setInstallMessage('App installed. Open it from the Windows Start menu.');
    };
    window.addEventListener('beforeinstallprompt', handleInstallPrompt);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  useEffect(() => {
    if (machines.length === 0) {
      setSelectedMachineId(null);
    } else if (!machines.some((machine) => machine.machine_id === selectedMachineId)) {
      setSelectedMachineId(machines[0].machine_id);
    }
  }, [machines, selectedMachineId]);

  useEffect(() => {
    if (!selectedMachineId) {
      setReadings([]);
      return undefined;
    }

    const controller = new AbortController();
    const fetchReadings = async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/readings?limit=100&machine_id=${encodeURIComponent(selectedMachineId)}`,
          { signal: controller.signal },
        );
        if (!response.ok) {
          throw new Error('Failed to load sensor history from the API');
        }
        const readingData = await response.json();
        setReadings(readingData.slice().reverse());
      } catch (fetchError) {
        if (fetchError.name !== 'AbortError') {
          setError(fetchError instanceof TypeError
            ? 'Cannot reach the API. Start the app with START-APP.bat and check that the backend is running.'
            : fetchError.message || 'Unable to load sensor history.');
        }
      }
    };

    fetchReadings();
    const intervalId = window.setInterval(fetchReadings, 8000);
    return () => {
      controller.abort();
      window.clearInterval(intervalId);
    };
  }, [selectedMachineId]);

  const summaryCards = useMemo(() => {
    const openAlerts = machines.reduce((total, machine) => total + Number(machine.open_alerts || 0), 0);
    const totalMachines = machines.length;
    const runningMachines = machines.filter((machine) => (machine.status || '').toLowerCase() === 'running').length;
    const avgTemperature = totalMachines
      ? (machines.reduce((sum, machine) => sum + Number(machine.temperature || 0), 0) / totalMachines).toFixed(1)
      : '0.0';

    return [
      { label: 'Total Machines', value: String(totalMachines), icon: Cpu },
      { label: 'Active Alerts', value: String(openAlerts), icon: AlertTriangle },
      { label: 'Running Machines', value: String(runningMachines), icon: Package },
      { label: 'Avg. Temp', value: `${avgTemperature}°C`, icon: Gauge },
    ];
  }, [machines]);

  const selectedMachine = machines.find((machine) => machine.machine_id === selectedMachineId) || machines[0] || null;
  const filteredMachines = useMemo(() => {
    const search = machineSearch.trim().toLowerCase();
    return machines.filter((machine) => {
      const matchesSearch = machine.machine_id.toLowerCase().includes(search);
      const matchesStatus = statusFilter === 'all' || machine.status.toLowerCase() === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [machineSearch, machines, statusFilter]);

  const handleAcknowledge = async (alertId) => {
    setAcknowledgingIds((currentIds) => new Set(currentIds).add(alertId));
    try {
      const response = await fetch(`${API_BASE_URL}/api/alerts/${alertId}/acknowledge`, {
        method: 'PATCH',
      });
      if (!response.ok) {
        throw new Error('Unable to acknowledge alert');
      }
      await fetchDashboardData();
    } catch (ackError) {
      setError(ackError.message || 'Unable to acknowledge alert.');
    } finally {
      setAcknowledgingIds((currentIds) => {
        const nextIds = new Set(currentIds);
        nextIds.delete(alertId);
        return nextIds;
      });
    }
  };

  const handleNavigate = (target) => {
    setActiveSection(target);
    document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleInstallApp = async () => {
    if (!installPrompt) {
      setInstallMessage('In Microsoft Edge, use Settings and more (…) → Apps → Install this site as an app.');
      return;
    }
    await installPrompt.prompt();
    const result = await installPrompt.userChoice;
    if (result.outcome === 'accepted') {
      setInstallMessage('Installing app…');
    }
    setInstallPrompt(null);
  };

  const handleReadingSubmit = async (event) => {
    event.preventDefault();
    setSubmittingReading(true);
    setFormMessage('');
    try {
      const response = await fetch(`${API_BASE_URL}/api/readings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...readingForm,
          machine_id: readingForm.machine_id.trim(),
          temperature: Number(readingForm.temperature),
          vibration: Number(readingForm.vibration),
          humidity: Number(readingForm.humidity),
        }),
      });
      if (!response.ok) {
        const detail = await response.json().catch(() => null);
        throw new Error(detail?.detail ? JSON.stringify(detail.detail) : `Reading was rejected (${response.status}). Check the values and try again.`);
      }
      const reading = await response.json();
      setFormMessage(`${reading.machine_id} was added/updated with its first reading.`);
      await fetchDashboardData();
      setSelectedMachineId(reading.machine_id);
    } catch (submitError) {
      setFormMessage(submitError instanceof TypeError
        ? 'Cannot reach the API. Start the application with START-APP.bat.'
        : submitError.message || 'Unable to submit the machine reading.');
    } finally {
      setSubmittingReading(false);
    }
  };

  return (
    <div className="industrial-dashboard">
      <aside className="sidebar">
        <div className="brand-block">
          <div className="brand-mark">
            <Activity size={18} />
          </div>
          <div className="brand-text">AIoT Smart Industry Platform</div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map(({ label, icon: Icon, target }) => (
            <button
              key={label}
              className={`nav-item ${activeSection === target ? 'active' : ''}`}
              type="button"
              aria-current={activeSection === target ? 'page' : undefined}
              onClick={() => handleNavigate(target)}
            >
              <Icon size={16} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </aside>

      <main className="content-panel" id="dashboard">
        <header className="top-header">
          <div>
            <div className="top-kicker">Dashboard</div>
            <h1>Dashboard</h1>
            <p>Real-time monitoring of factory machines</p>
          </div>
          <div className="top-user">
            <button type="button" className="refresh-button install-button" onClick={handleInstallApp}>
              <Package size={15} />
              Install App
            </button>
            <button type="button" className="refresh-button" onClick={fetchDashboardData} aria-label="Refresh dashboard">
              <RefreshCw size={15} />
              Refresh
            </button>
            <div className="notification-badge">{machines.reduce((total, machine) => total + Number(machine.open_alerts || 0), 0)}</div>
            <div className="user-pill">User</div>
          </div>
        </header>

        {error ? <div className="error-banner">{error}</div> : null}

        <section className="summary-grid">
          {summaryCards.map((card) => (
            <SummaryMetric key={card.label} {...card} />
          ))}
        </section>

        <section className="overview-grid" id="machines">
          <div className="machine-card-panel">
            <div className="panel-header">
              <div>
                <h2>Machine Overview</h2>
                <p>Live machine performance</p>
              </div>
            </div>

            <form className="machine-ingest-form" onSubmit={handleReadingSubmit}>
              <h3>Add or connect a machine</h3>
              <p>Submit a first sensor reading to register a machine, or use this to send a manual reading.</p>
              <div className="ingest-fields">
                <label>
                  Machine ID
                  <input
                    required
                    maxLength="80"
                    value={readingForm.machine_id}
                    onChange={(event) => setReadingForm({ ...readingForm, machine_id: event.target.value })}
                    placeholder="e.g. MACHINE-04"
                  />
                </label>
                <label>
                  Temperature (°C)
                  <input
                    required
                    type="number"
                    min="-50"
                    max="300"
                    step="any"
                    value={readingForm.temperature}
                    onChange={(event) => setReadingForm({ ...readingForm, temperature: event.target.value })}
                  />
                </label>
                <label>
                  Vibration (mm/s)
                  <input
                    required
                    type="number"
                    min="0"
                    max="100"
                    step="any"
                    value={readingForm.vibration}
                    onChange={(event) => setReadingForm({ ...readingForm, vibration: event.target.value })}
                  />
                </label>
                <label>
                  Humidity (%)
                  <input
                    required
                    type="number"
                    min="0"
                    max="100"
                    step="any"
                    value={readingForm.humidity}
                    onChange={(event) => setReadingForm({ ...readingForm, humidity: event.target.value })}
                  />
                </label>
                <label>
                  Status
                  <select
                    value={readingForm.status}
                    onChange={(event) => setReadingForm({ ...readingForm, status: event.target.value })}
                  >
                    <option value="running">Running</option>
                    <option value="idle">Idle</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="offline">Offline</option>
                  </select>
                </label>
                <button type="submit" className="primary-btn" disabled={submittingReading}>
                  {submittingReading ? 'Sending…' : 'Add machine / send reading'}
                </button>
              </div>
              {formMessage ? <p className="form-message" role="status">{formMessage}</p> : null}
            </form>

            <div className="machine-filters">
              <label className="machine-search">
                <Search size={16} aria-hidden="true" />
                <input
                  type="search"
                  value={machineSearch}
                  onChange={(event) => setMachineSearch(event.target.value)}
                  placeholder="Search machine ID"
                  aria-label="Search machines by ID"
                />
              </label>
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                aria-label="Filter machines by status"
              >
                <option value="all">All statuses</option>
                <option value="running">Running</option>
                <option value="idle">Idle</option>
                <option value="maintenance">Maintenance</option>
                <option value="offline">Offline</option>
              </select>
            </div>

            {loading && machines.length === 0 ? (
              <div className="empty-state">Loading machine data…</div>
            ) : (
              <div className="machine-grid">
                {filteredMachines.map((machine, index) => (
                  <button
                    key={machine.machine_id}
                    type="button"
                    className={`machine-tile machine-tile-button ${selectedMachineId === machine.machine_id ? 'selected' : ''}`}
                    onClick={() => setSelectedMachineId(machine.machine_id)}
                  >
                    <div className="tile-top-row">
                      <span className="tile-name">{machine.machine_id}</span>
                      <span className={`status-badge ${getMachineStatusClass(machine.status)}`}>
                        {getMachineStatusLabel(machine.status)}
                      </span>
                    </div>
                    <div className="tile-image" style={{ backgroundImage: `url(${machineImages[index % machineImages.length]})` }} />
                    <div className="tile-metrics">
                      <div><Thermometer size={14} /> {Number(machine.temperature).toFixed(1)}°C</div>
                      <div><Zap size={14} /> {Number(machine.vibration).toFixed(2)} mm/s</div>
                      <div><Gauge size={14} /> {Math.round(Number(machine.humidity))}% RH</div>
                    </div>
                  </button>
                ))}
                {filteredMachines.length === 0 ? (
                  <div className="empty-state machine-empty-state">No machines match these filters.</div>
                ) : null}
              </div>
            )}
          </div>

          <div className="detail-panel">
            {selectedMachine ? (
              <>
                <div className="panel-header">
                  <div>
                    <h2>Machine Details</h2>
                    <p>{selectedMachine.machine_id}</p>
                  </div>
                  <button type="button" className="warn-button">
                    {getMachineStatusLabel(selectedMachine.status)}
                  </button>
                </div>

                <div className="detail-image" style={{ backgroundImage: `url(${machineImages[(machines.findIndex((machine) => machine.machine_id === selectedMachine.machine_id) + 1) % machineImages.length]})` }} />

                <div className="detail-stats">
                  <div className="stat-block">
                    <span className="stat-label">Temperature</span>
                    <strong>{Number(selectedMachine.temperature).toFixed(1)}°C</strong>
                  </div>
                  <div className="stat-block">
                    <span className="stat-label">Vibration</span>
                    <strong>{Number(selectedMachine.vibration).toFixed(2)} mm/s</strong>
                  </div>
                  <div className="stat-block">
                    <span className="stat-label">Humidity</span>
                    <strong>{Number(selectedMachine.humidity).toFixed(1)}%</strong>
                  </div>
                  <div className="stat-block">
                    <span className="stat-label">Status</span>
                    <strong>{getMachineStatusLabel(selectedMachine.status)}</strong>
                  </div>
                </div>

                <div className="last-updated">Last updated: {formatTimestamp(selectedMachine.timestamp)}</div>
              </>
            ) : (
              <div className="empty-state">No machine selected.</div>
            )}
          </div>
        </section>

        <section className="bottom-grid">
          <div className="quality-panel panel-box" id="quality-inspection">
            <div className="panel-header">
              <div>
                <h2>AI Quality Inspection</h2>
                <p>Detect defective products using computer vision</p>
              </div>
            </div>

            <div className="inspection-stage">
              <div className="result-box">
                <span className="result-tag ok">OK 0.98</span>
                <span className="result-tag defect">DEFECT 0.92</span>
              </div>
              <div className="inspection-visual">
                <div className="inspection-product" />
              </div>
            </div>

            <div className="inspection-summary">
              <div>
                <span>Total Products</span>
                <strong>50</strong>
              </div>
              <div>
                <span>Good Products</span>
                <strong>47</strong>
              </div>
              <div>
                <span>Defective Products</span>
                <strong>3</strong>
              </div>
              <div>
                <span>Accuracy</span>
                <strong>94.0%</strong>
              </div>
            </div>
          </div>

          <div className="robot-panel panel-box" id="robotics">
            <div className="panel-header">
              <div>
                <h2>Robotic Arm Simulation</h2>
                <p>Automatic sorting of products</p>
              </div>
            </div>

            <div className="robot-scene">
              <div className="robot-visual" />
            </div>

            <div className="robot-controls">
              <div className="status-inline"><span className="live-dot" /> Robot Status: Running</div>
              <div className="control-row">
                <button className="primary-btn" type="button">Start</button>
                <button className="secondary-btn" type="button">Stop</button>
                <button className="danger-btn" type="button">Reset</button>
              </div>
            </div>
          </div>
        </section>

        <section className="alerts-panel panel-box" id="alerts">
          <div className="panel-header">
            <div>
              <h2>Machine Alerts</h2>
              <p>Real-time alerts and notifications</p>
            </div>
          </div>

          <table className="alerts-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Time</th>
                <th>Machine</th>
                <th>Type</th>
                <th>Message</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {alerts.length === 0 ? (
                <tr>
                  <td colSpan="7">
                    <div className="empty-state">No alerts available.</div>
                  </td>
                </tr>
              ) : (
                alerts.map((alert) => (
                  <tr key={alert.id}>
                    <td>{alert.id}</td>
                    <td>{formatTimestamp(alert.created_at)}</td>
                    <td>{alert.machine_id}</td>
                    <td>
                      <span className={`type-chip ${alert.severity || 'info'}`}>
                        {alert.severity ? alert.severity.charAt(0).toUpperCase() + alert.severity.slice(1) : 'Info'}
                      </span>
                    </td>
                    <td>{alert.message}</td>
                    <td>
                      <span className={`state-chip ${alert.acknowledged === 0 ? 'new' : 'acknowledged'}`}>
                        {alert.acknowledged === 0 ? 'New' : 'Acknowledged'}
                      </span>
                    </td>
                    <td>
                      {alert.acknowledged === 0 ? (
                        <button
                          type="button"
                          className="table-action"
                          onClick={() => handleAcknowledge(alert.id)}
                          disabled={acknowledgingIds.has(alert.id)}
                        >
                          {acknowledgingIds.has(alert.id) ? 'Updating…' : 'Acknowledge'}
                        </button>
                      ) : (
                        <span className="muted-action">Closed</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>

        <section className="analytics-section" id="analytics">
          <div className="analytics-card panel-box">
            <div className="panel-header">
              <div>
                <h2>Machine Uptime</h2>
              </div>
            </div>
            <div className="donut-wrap">
              <div className="donut-chart">
                <div className="donut-inner">98.5%</div>
              </div>
              <div className="legend-list">
                <div><span className="legend-dot green" /> Running</div>
                <div><span className="legend-dot amber" /> Idle</div>
                <div><span className="legend-dot red" /> Error</div>
              </div>
            </div>
          </div>

          <div className="analytics-card panel-box temperature-trend-card" id="live-sensors">
            <div className="panel-header">
              <div>
                <h2>Temperature Trend</h2>
                <p>{selectedMachine ? `${selectedMachine.machine_id} · recent sensor readings` : 'Select a machine to view its history'}</p>
              </div>
            </div>
            {readings.length > 0 ? (
              <div className="temperature-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={readings} margin={{ top: 8, right: 12, left: -18, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#dfe8f5" />
                    <XAxis
                      dataKey="timestamp"
                      tickFormatter={formatChartTime}
                      minTickGap={24}
                      tick={{ fill: '#71839c', fontSize: 10 }}
                    />
                    <YAxis
                      domain={['dataMin - 2', 'dataMax + 2']}
                      tick={{ fill: '#71839c', fontSize: 10 }}
                      unit="°"
                      width={42}
                    />
                    <Tooltip
                      labelFormatter={(value) => formatTimestamp(value)}
                      formatter={(value) => [`${Number(value).toFixed(1)} °C`, 'Temperature']}
                    />
                    <Line
                      type="monotone"
                      dataKey="temperature"
                      stroke="#2d8cff"
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="empty-state chart-empty-state">
                {selectedMachine ? 'Waiting for sensor readings…' : 'No machine selected.'}
              </div>
            )}
          </div>

          <div className="analytics-card panel-box">
            <div className="panel-header">
              <div>
                <h2>Production Output</h2>
              </div>
            </div>
            <div className="bar-graph">
              {[48, 72, 55, 70, 60, 82, 76].map((value, index) => (
                <div key={index} className="bar-stack">
                  <span style={{ height: `${value}%` }} />
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="settings-panel panel-box" id="settings">
          <div className="panel-header">
            <div>
              <h2>Settings &amp; connection</h2>
              <p>Local API connection for this dashboard</p>
            </div>
            <span className={`connection-state ${error ? 'disconnected' : 'connected'}`}>
              <span className="live-dot" />
              {error ? 'Connection issue' : loading ? 'Checking…' : 'Connected'}
            </span>
          </div>
          <p className="settings-endpoint">Backend API: <code>http://127.0.0.1:8000</code></p>
          <p className="settings-help">If the dashboard cannot connect, run <strong>START-APP.bat</strong> from the project folder. To use real sensors, send readings to the API as described in README.</p>
          {installMessage ? <p className="settings-help" role="status">{installMessage}</p> : null}
          <button type="button" className="refresh-button install-settings-button" onClick={handleInstallApp}>
            <Package size={15} />
            Install as Windows app
          </button>
          <button type="button" className="refresh-button" onClick={fetchDashboardData}>
            <RefreshCw size={15} />
            Check connection
          </button>
        </section>

      </main>
    </div>
  );
}
