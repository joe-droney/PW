    const { useState, useEffect, useMemo } = React;

    const ROWS = 5;
    const COLS = 8;
    const TOTAL_TIME = 120;

    const createPlot = () => ({ status: 'empty', progress: 0 });

    const formatTime = (seconds) => {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    function FarmingSimApp() {
      const [plots, setPlots] = useState(() => Array.from({ length: ROWS * COLS }, createPlot));
      const [score, setScore] = useState(0);
      const [highScore, setHighScore] = useState(0);
      const [timeLeft, setTimeLeft] = useState(TOTAL_TIME);
      const [running, setRunning] = useState(false);
      const [rainCooldown, setRainCooldown] = useState(0);
      const [rainActive, setRainActive] = useState(false);
      const [message, setMessage] = useState('Plant seeds to start the season.');

      const emptyPlots = useMemo(() => plots.filter((plot) => plot.status === 'empty').length, [plots]);
      const readyPlots = useMemo(() => plots.filter((plot) => plot.status === 'ready').length, [plots]);
      const growingPlots = useMemo(() => plots.filter((plot) => plot.status === 'growing').length, [plots]);

      useEffect(() => {
        if (!running) {
          return undefined;
        }
        const id = setInterval(() => {
          setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(id);
      }, [running]);

      useEffect(() => {
        if (!running) {
          return undefined;
        }
        const id = setInterval(() => {
          setPlots((prev) =>
            prev.map((plot) => {
              if (plot.status !== 'growing') {
                return plot;
              }
              const increment = rainActive ? 0.45 : 0.18;
              const nextProgress = Math.min(plot.progress + increment, 1);
              if (nextProgress >= 1) {
                return { status: 'ready', progress: 1 };
              }
              if (nextProgress !== plot.progress) {
                return { status: 'growing', progress: nextProgress };
              }
              return plot;
            })
          );
        }, 1000);
        return () => clearInterval(id);
      }, [running, rainActive]);

      useEffect(() => {
        if (rainCooldown <= 0) {
          return undefined;
        }
        const id = setInterval(() => {
          setRainCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
        }, 1000);
        return () => clearInterval(id);
      }, [rainCooldown]);

      useEffect(() => {
        if (!rainActive) {
          return undefined;
        }
        const id = setTimeout(() => setRainActive(false), 1500);
        return () => clearTimeout(id);
      }, [rainActive]);

      useEffect(() => {
        setHighScore((prev) => (score > prev ? score : prev));
      }, [score]);

      useEffect(() => {
        if (timeLeft === 0 && running) {
          setRunning(false);
        }
        if (timeLeft === 0) {
          setMessage('Time is up! Reset to start a new round.');
        }
      }, [timeLeft, running]);

      const plantCrop = () => {
        if (timeLeft === 0) {
          setMessage('Season ended. Reset to play again.');
          return;
        }
        if (emptyPlots === 0) {
          setMessage('All plots are full—harvest to make space.');
          return;
        }
        setPlots((prev) => {
          const next = prev.slice();
          const slot = next.findIndex((plot) => plot.status === 'empty');
          if (slot !== -1) {
            next[slot] = { status: 'growing', progress: 0.05 };
          }
          return next;
        });
        if (!running) {
          setRunning(true);
        }
        setMessage('Seed planted! Keep an eye on the field.');
      };

      const harvestCrop = () => {
        if (readyPlots === 0) {
          setMessage('No fully grown crops to harvest yet.');
          return;
        }
        setPlots((prev) => prev.map((plot) => (plot.status === 'ready' ? createPlot() : plot)));
        setScore((prev) => prev + readyPlots * 10);
        setMessage(`Harvested ${readyPlots} crop${readyPlots > 1 ? 's' : ''}!`);
      };

      const triggerRain = () => {
        if (timeLeft === 0) {
          setMessage('Season ended. Reset to play again.');
          return;
        }
        if (rainCooldown > 0) {
          setMessage('Rain cloud is recharging.');
          return;
        }
        if (growingPlots === 0) {
          setMessage('Plant crops before calling in the rain.');
          return;
        }
        setRainActive(true);
        setRainCooldown(30);
        setPlots((prev) =>
          prev.map((plot) =>
            plot.status === 'growing' ? { status: 'ready', progress: 1 } : plot
          )
        );
        setMessage('Rain boost! Crops are ready to harvest.');
      };

      const resetGame = () => {
        setPlots(Array.from({ length: ROWS * COLS }, createPlot));
        setScore(0);
        setTimeLeft(TOTAL_TIME);
        setRunning(false);
        setRainCooldown(0);
        setRainActive(false);
        setMessage('Fields cleared—ready to plant.');
      };

      return (
        <div className={`farming-sim ${rainActive ? 'farming-sim--rain' : ''}`}>
          <header className="farming-sim__status">
            <div>
              <span>Score</span>
              <strong>{score}</strong>
            </div>
            <div>
              <span>High Score</span>
              <strong>{highScore}</strong>
            </div>
            <div>
              <span>Time</span>
              <strong>{formatTime(timeLeft)}</strong>
            </div>
            <div>
              <span>Rain</span>
              <strong>{rainCooldown > 0 ? `${rainCooldown}s` : 'Ready'}</strong>
            </div>
          </header>
          <div className="farming-sim__controls">
            <button type="button" onClick={plantCrop} disabled={emptyPlots === 0 || timeLeft === 0}>
              Plant
            </button>
            <button type="button" onClick={harvestCrop} disabled={readyPlots === 0}>
              Harvest
            </button>
            <button
              type="button"
              onClick={triggerRain}
              disabled={rainCooldown > 0 || growingPlots === 0 || timeLeft === 0}
            >
              {rainCooldown > 0 ? `Rain (${rainCooldown}s)` : 'Rain'}
            </button>
            <button type="button" onClick={resetGame}>
              Reset
            </button>
          </div>
          <div className="farming-sim__field" role="grid" aria-label="Crop field">
            {plots.map((plot, index) => (
              <div
                key={index}
                className={`plot plot--${plot.status}`}
                role="gridcell"
                aria-label={`Plot ${index + 1}: ${plot.status}`}
              >
                <div className="plot__soil" />
                {plot.status !== 'empty' && (
                  <div
                    className="plot__crop"
                    style={{ height: `${Math.max(plot.progress * 100, 10)}%` }}
                  />
                )}
              </div>
            ))}
          </div>
          <footer className="farming-sim__footer">
            <p className="farming-sim__message">{message}</p>
          </footer>
        </div>
      );
    }

    ReactDOM.createRoot(document.getElementById('farming-sim-root')).render(<FarmingSimApp />);
