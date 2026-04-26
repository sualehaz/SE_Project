import React, { useState } from 'react';
import { journeyAPI } from '../utils/api';
import './JourneyPlanner.css';

const JourneyPlanner = () => {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!from.trim() || !to.trim()) {
      setError('Please enter both origin and destination areas.');
      return;
    }
    setLoading(true);
    setError('');
    setResults(null);
    try {
      const res = await journeyAPI.plan(from, to);
      setResults(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to plan journey. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const swapLocations = () => {
    const temp = from;
    setFrom(to);
    setTo(temp);
    setResults(null);
  };

  return (
    <div className="journey-page">
      <div className="journey-hero">
        <div className="hero-bg-grid"></div>
        <div className="hero-content">
          <div className="hero-badge">KARACHI BRT SYSTEM</div>
          <h1 className="hero-title">
            WHERE ARE YOU<br />
            <span className="hero-title-red">HEADED?</span>
          </h1>
          <p className="hero-desc">Find the fastest bus route across Karachi's Red Bus network</p>

          <form className="search-form" onSubmit={handleSearch}>
            <div className="search-inputs">
              <div className="search-field">
                <label className="field-label">
                  <span className="field-dot from-dot"></span>
                  FROM
                </label>
                <input
                  type="text"
                  className="field-input"
                  placeholder="e.g. Saddar, Clifton, Nazimabad..."
                  value={from}
                  onChange={e => setFrom(e.target.value)}
                />
              </div>

              <button type="button" className="swap-btn" onClick={swapLocations} title="Swap">
                ⇅
              </button>

              <div className="search-field">
                <label className="field-label">
                  <span className="field-dot to-dot"></span>
                  TO
                </label>
                <input
                  type="text"
                  className="field-input"
                  placeholder="e.g. Gulshan, Korangi, DHA..."
                  value={to}
                  onChange={e => setTo(e.target.value)}
                />
              </div>
            </div>

            {error && <div className="search-error">{error}</div>}

            <button type="submit" className="search-btn" disabled={loading}>
              {loading ? (
                <span className="loading-dots"><span></span><span></span><span></span></span>
              ) : (
                <>🔍 PLAN MY JOURNEY</>
              )}
            </button>
          </form>
        </div>
      </div>

      {results && (
        <div className="results-section animate-slide-up">
          <div className="results-container">
            {/* Nearest stop warnings */}
            {!results.from_exact && (
              <div className="notice-card">
                <span className="notice-icon">📍</span>
                <div>
                  <strong>No stop found in "{from}"</strong>
                  <p>Showing nearest stops: {results.nearest_from?.map(s => s.name).join(', ')}</p>
                </div>
              </div>
            )}
            {!results.to_exact && (
              <div className="notice-card">
                <span className="notice-icon">📍</span>
                <div>
                  <strong>No stop found in "{to}"</strong>
                  <p>Showing nearest stops: {results.nearest_to?.map(s => s.name).join(', ')}</p>
                </div>
              </div>
            )}

            <div className="results-header">
              <h2 className="results-title">
                {results.data?.length > 0
                  ? `${results.data.length} Route${results.data.length > 1 ? 's' : ''} Found`
                  : 'No Direct Routes Found'}
              </h2>
              {results.data?.length > 0 && (
                <span className="results-from-to">{from} → {to}</span>
              )}
            </div>

            {results.data?.length === 0 && (
              <div className="no-results">
                <div className="no-results-icon">🚫</div>
                <h3>No routes available between these areas</h3>
                <p>Try nearby areas or check our routes page for available stops.</p>
              </div>
            )}

            <div className="route-cards">
              {results.data?.map((route, idx) => (
                <RouteCard key={idx} route={route} index={idx} />
              ))}
            </div>
          </div>
        </div>
      )}

      {!results && !loading && (
        <div className="quick-areas">
          <div className="quick-areas-inner">
            <p className="quick-label">Popular areas:</p>
            <div className="quick-chips">
              {['Saddar','Clifton','Nazimabad','Gulshan','DHA','Korangi','Surjani Town','Kemari','Liaquatabad','Airport'].map(area => (
                <button key={area} className="area-chip" onClick={() => !from ? setFrom(area) : setTo(area)}>
                  {area}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const RouteCard = ({ route, index }) => {
  const isTransfer = route.type === 'transfer';
  const duration = isTransfer ? route.total_minutes : route.duration_minutes;

  return (
    <div className="route-card" style={{ animationDelay: `${index * 0.1}s` }}>
      <div className="route-card-header">
        <div className="route-type-badge" style={{ background: isTransfer ? 'var(--yellow)' : 'var(--green)' }}>
          {isTransfer ? '⟷ TRANSFER' : '⇒ DIRECT'}
        </div>
        <div className="route-duration">
          <span className="duration-num">{duration}</span>
          <span className="duration-unit">min</span>
        </div>
      </div>

      <div className="route-path">
        <div className="path-stop">
          <div className="path-dot from"></div>
          <div className="path-info">
            <div className="path-stop-name">{route.from_stop?.name}</div>
            <div className="path-stop-area">{route.from_stop?.area}</div>
          </div>
        </div>

        {!isTransfer ? (
          <div className="path-segment direct">
            <div className="segment-line" style={{ borderColor: route.route?.color || '#CC0000' }}></div>
            <div className="segment-label" style={{ color: route.route?.color || '#CC0000' }}>
              <span className="segment-dot" style={{ background: route.route?.color || '#CC0000' }}></span>
              {route.route?.name}
              <span className="segment-direction">({route.direction})</span>
            </div>
          </div>
        ) : (
          <>
            <div className="path-segment">
              <div className="segment-line" style={{ borderColor: route.segment1?.route_color || '#CC0000' }}></div>
              <div className="segment-label" style={{ color: route.segment1?.route_color || '#CC0000' }}>
                <span className="segment-dot" style={{ background: route.segment1?.route_color }}></span>
                {route.segment1?.route_name}
                <span className="segment-mins">~{route.segment1?.duration_minutes}min</span>
              </div>
            </div>
            <div className="transfer-stop">
              <div className="transfer-icon">⟳</div>
              <div className="transfer-info">
                <span className="transfer-label">Transfer at</span>
                <span className="transfer-name">{route.transfer_stop_name}</span>
              </div>
            </div>
            <div className="path-segment">
              <div className="segment-line" style={{ borderColor: route.segment2?.route_color || '#0066CC' }}></div>
              <div className="segment-label" style={{ color: route.segment2?.route_color || '#0066CC' }}>
                <span className="segment-dot" style={{ background: route.segment2?.route_color }}></span>
                {route.segment2?.route_name}
                <span className="segment-mins">~{route.segment2?.duration_minutes}min</span>
              </div>
            </div>
          </>
        )}

        <div className="path-stop">
          <div className="path-dot to"></div>
          <div className="path-info">
            <div className="path-stop-name">{route.to_stop?.name}</div>
            <div className="path-stop-area">{route.to_stop?.area}</div>
          </div>
        </div>
      </div>

      {route.buses && route.buses.length > 0 && (
        <div className="route-buses">
          <div className="buses-label">Next buses at your stop:</div>
          <div className="bus-etas">
            {route.buses.map((bus, i) => (
              <div key={i} className="bus-eta-chip">
                <span className="bus-eta-num">{bus.bus_number}</span>
                <span className="bus-eta-time">
                  {bus.eta_minutes != null ? `~${bus.eta_minutes} min` : 'Arriving'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default JourneyPlanner;
