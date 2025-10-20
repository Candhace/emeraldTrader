import React, { useState, useEffect, useCallback } from 'react';

// === API SIMULATION & UTILITIES ===
// NOTE: In a real application, these functions would fetch data from a financial API (e.g., Finnhub, Alpha Vantage, Polygon.io).
// Commercial use of real-time data requires paid licenses.

// Mock News Data
const mockNews = {
  AAPL: {
    summary: "Apple is set to release its new 'M3 Ultra' chip details next week, sparking optimism around its Mac division. Analysts are currently focused on whether iPhone sales in China can maintain momentum through the holiday quarter.",
    sentiment: "Positive"
  },
  TSLA: {
    summary: "Tesla announced a minor recall for its recent batch of Model Y vehicles due to a software glitch in the autopilot system. Stock is under pressure following reports of increased competition from European EV makers in the luxury segment.",
    sentiment: "Negative"
  },
  MSFT: {
    summary: "Microsoft secured a massive cloud computing contract with the U.S. military. The company's focus on integrating Generative AI into its core office suite products continues to be the primary growth driver this quarter.",
    sentiment: "Strongly Positive"
  },
  AMZN: {
    summary: "Amazon's logistics and fulfillment costs were higher than expected last month, causing concern, but its AWS cloud division continues to outperform expectations, keeping the overall outlook stable.",
    sentiment: "Neutral"
  },
  NVDA: {
    summary: "Nvidia's new 'H200' chip pre-orders exceeded all market expectations, solidifying its dominant position in the AI infrastructure market. Stock price is consolidating after a significant rally.",
    sentiment: "Positive"
  },
};

// Utility function to generate mock candlestick data
const generateMockCandleData = (ticker, days = 20) => {
  let data = [];
  let basePrice = { 'AAPL': 170, 'TSLA': 240, 'MSFT': 350, 'AMZN': 130, 'NVDA': 480 }[ticker] || 100;
  let currentPrice = basePrice;

  for (let i = days; i >= 1; i--) {
    const open = currentPrice;
    const closeDelta = Math.random() * 5 - 2.5; // Change between -2.5 and +2.5
    const close = open + closeDelta;

    const high = Math.max(open, close) + (Math.random() * 1);
    const low = Math.min(open, close) - (Math.random() * 1);
    
    // Convert date to YYYY-MM-DD
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateString = date.toISOString().split('T')[0];

    data.push({
      time: dateString,
      open: parseFloat(open.toFixed(2)),
      high: parseFloat(high.toFixed(2)),
      low: parseFloat(low.toFixed(2)),
      close: parseFloat(close.toFixed(2)),
      volume: Math.floor(Math.random() * 10000000)
    });
    currentPrice = close;
  }
  return data;
};

// === CANDLESTICK CHART COMPONENT (Uses HTML Canvas for plotting) ===

const CandlestickChart = ({ data, ticker }) => {
  const canvasRef = React.useRef(null);
  const [chartData, setChartData] = useState([]);
  
  // Use a fixed color scheme
  const GREEN = '#10B981'; // Tailwind emerald-500
  const RED = '#EF4444'; // Tailwind red-500
  const BACKGROUND_COLOR = '#F3F4F6'; // Tailwind gray-100

  // Simulate data fetching (replace with API fetch in production)
  useEffect(() => {
    setChartData(generateMockCandleData(ticker));
  }, [ticker, data]);

  const drawChart = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || chartData.length === 0) return;

    const ctx = canvas.getContext('2d');
    const DENSITY = window.devicePixelRatio || 1;
    
    // Set canvas resolution for crisp display
    const rect = canvas.parentNode.getBoundingClientRect();
    canvas.width = rect.width * DENSITY;
    canvas.height = 300 * DENSITY;
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = '300px';

    ctx.scale(DENSITY, DENSITY);
    ctx.clearRect(0, 0, canvas.width / DENSITY, canvas.height / DENSITY);
    
    // Define drawing area
    const PADDING = 20;
    const DRAW_HEIGHT = 300 - 2 * PADDING;
    const DRAW_WIDTH = rect.width - 2 * PADDING;
    const CHART_AREA = { x: PADDING, y: PADDING, width: DRAW_WIDTH, height: DRAW_HEIGHT };

    // Find min/max price for scaling
    const prices = chartData.flatMap(d => [d.high, d.low]);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const priceRange = maxPrice - minPrice;

    // Drawing utility functions
    const getY = (price) => {
      if (priceRange === 0) return CHART_AREA.y + CHART_AREA.height / 2;
      return CHART_AREA.y + CHART_AREA.height - ((price - minPrice) / priceRange) * CHART_AREA.height;
    };

    const getX = (index) => {
      const barSpacing = DRAW_WIDTH / chartData.length;
      return CHART_AREA.x + index * barSpacing + barSpacing / 2;
    };

    // Draw background (optional, but good practice)
    ctx.fillStyle = BACKGROUND_COLOR;
    ctx.fillRect(0, 0, rect.width, 300);
    
    // Draw the candlesticks
    chartData.forEach((d, index) => {
      const x = getX(index);
      const isBullish = d.close >= d.open;
      const bodyTop = isBullish ? d.close : d.open;
      const bodyBottom = isBullish ? d.open : d.close;
      const candleColor = isBullish ? GREEN : RED;

      const yTop = getY(bodyTop);
      const yBottom = getY(bodyBottom);
      const yHigh = getY(d.high);
      const yLow = getY(d.low);

      const barWidth = Math.max(2, DRAW_WIDTH / chartData.length / 3);

      // Draw Wick (High to Low)
      ctx.beginPath();
      ctx.strokeStyle = candleColor;
      ctx.lineWidth = 1;
      ctx.moveTo(x, yHigh);
      ctx.lineTo(x, yLow);
      ctx.stroke();

      // Draw Body (Open to Close)
      ctx.fillStyle = candleColor;
      ctx.fillRect(x - barWidth / 2, yTop, barWidth, yBottom - yTop);
    });
    
    // Draw Y-axis Labels (Prices)
    ctx.fillStyle = '#4B5563'; // Tailwind gray-600
    ctx.font = '10px Inter, sans-serif';
    const numLabels = 5;
    for (let i = 0; i < numLabels; i++) {
        const price = minPrice + (priceRange / (numLabels - 1)) * i;
        const y = getY(price);
        // Draw horizontal guide line
        ctx.strokeStyle = '#D1D5DB'; // Tailwind gray-300
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(CHART_AREA.x, y);
        ctx.lineTo(CHART_AREA.x + CHART_AREA.width, y);
        ctx.stroke();
        
        // Draw price text
        ctx.textAlign = 'right';
        ctx.fillText(`$${price.toFixed(2)}`, CHART_AREA.x - 5, y + 4);
    }
    
    // Draw X-axis Labels (Dates - only show first, middle, last)
    ctx.textAlign = 'center';
    const indicesToShow = [0, Math.floor(chartData.length / 2), chartData.length - 1];
    indicesToShow.forEach(index => {
        const d = chartData[index];
        const x = getX(index);
        ctx.fillText(d.time.substring(5), x, CHART_AREA.y + CHART_AREA.height + 15);
    });
    
    // Final Ticker Label
    ctx.fillStyle = '#111827'; // Tailwind gray-900
    ctx.font = 'bold 16px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${ticker} - Daily Chart (20 Days)`, 10, 20);

  }, [chartData, ticker, GREEN, RED, BACKGROUND_COLOR]);

  // Handle resizing and data changes
  useEffect(() => {
    drawChart();
    window.addEventListener('resize', drawChart);
    return () => window.removeEventListener('resize', drawChart);
  }, [drawChart]);


  return (
    <div className="relative w-full h-[300px] bg-gray-100 rounded-lg overflow-hidden border border-gray-200 shadow-inner">
        <canvas ref={canvasRef} />
    </div>
  );
};

// === MAIN APPLICATION COMPONENT ===

// Helper to determine sentiment color
const getSentimentColor = (sentiment) => {
  switch (sentiment) {
    case 'Strongly Positive': return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    case 'Positive': return 'bg-green-100 text-green-800 border-green-300';
    case 'Neutral': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
    case 'Negative': return 'bg-red-100 text-red-800 border-red-300';
    default: return 'bg-gray-100 text-gray-800 border-gray-300';
  }
};

const App = () => {
  const defaultWatchlist = ['AAPL', 'TSLA', 'MSFT'];
  const [watchlist, setWatchlist] = useState(defaultWatchlist);
  const [selectedTicker, setSelectedTicker] = useState(defaultWatchlist[0]);
  const [newTicker, setNewTicker] = useState('');
  
  // Get data for the selected ticker
  const currentNews = mockNews[selectedTicker] || { summary: "No recent news found for this ticker.", sentiment: "Neutral" };
  const sentimentClasses = getSentimentColor(currentNews.sentiment);

  const handleAddTicker = (e) => {
    e.preventDefault();
    const ticker = newTicker.toUpperCase().trim();
    if (ticker && !watchlist.includes(ticker) && Object.keys(mockNews).includes(ticker) && watchlist.length < 5) {
      setWatchlist([...watchlist, ticker]);
      setSelectedTicker(ticker);
      setNewTicker('');
    } else if (watchlist.length >= 5) {
        console.error("Watchlist is full (max 5 tickers)."); 
    } else if (watchlist.includes(ticker)) {
        console.error("Ticker already in watchlist.");
    } else {
        console.error("Invalid or unsupported ticker.");
    }
  };
  
  const handleRemoveTicker = (tickerToRemove) => {
      const newWatchlist = watchlist.filter(t => t !== tickerToRemove);
      setWatchlist(newWatchlist);
      
      // If the currently selected ticker is removed, default back to the first one available
      if (selectedTicker === tickerToRemove) {
          setSelectedTicker(newWatchlist.length > 0 ? newWatchlist[0] : null);
      }
  };

  if (!selectedTicker && watchlist.length > 0) {
      setSelectedTicker(watchlist[0]);
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-8 font-['Inter']">
      {/* Tailwind is included via the main index.html file's setup, so we remove the script tag here. */}
      <div className="max-w-6xl mx-auto">
        <header className="mb-8 p-6 bg-white rounded-xl shadow-lg border-t-4 border-emerald-500">
          <h1 className="text-3xl font-extrabold text-gray-900 mb-1">
            Beginner Trader Watchlist
          </h1>
          <p className="text-gray-600">
            Track up to 5 stocks. See simple news summaries and daily candlestick movements to guide your decisions.
          </p>
          <div className="mt-4 flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4">
            <form onSubmit={handleAddTicker} className="flex flex-grow max-w-sm">
                <input
                  type="text"
                  placeholder="Enter Ticker (e.g., AMZN)"
                  value={newTicker}
                  onChange={(e) => setNewTicker(e.target.value.toUpperCase())}
                  maxLength={5}
                  className="p-3 border border-gray-300 rounded-l-lg focus:ring-emerald-500 focus:border-emerald-500 flex-grow uppercase"
                />
                <button
                  type="submit"
                  disabled={watchlist.length >= 5}
                  className={`px-4 py-3 text-white font-semibold rounded-r-lg transition duration-150 ${
                    watchlist.length >= 5 ? 'bg-gray-400 cursor-not-allowed' : 'bg-emerald-500 hover:bg-emerald-600 shadow-md'
                  }`}
                >
                  Add ({watchlist.length}/5)
                </button>
            </form>
            <p className="text-sm text-gray-500 pt-3 italic">
                (Available Mock Tickers: AAPL, TSLA, MSFT, AMZN, NVDA)
            </p>
          </div>
        </header>

        {/* Watchlist Ticker Selector */}
        <div className="mb-8 p-4 bg-white rounded-xl shadow border border-gray-200">
          <h2 className="text-xl font-semibold text-gray-800 mb-3">Your Watchlist</h2>
          <div className="flex flex-wrap gap-3">
            {watchlist.length > 0 ? watchlist.map(ticker => (
              <div
                key={ticker}
                className={`relative flex items-center p-3 rounded-full cursor-pointer transition duration-150 border-2 ${
                  selectedTicker === ticker ? 'bg-emerald-500 text-white border-emerald-600 shadow-lg scale-105' : 'bg-gray-100 text-gray-700 hover:bg-emerald-100 hover:border-emerald-500'
                }`}
                onClick={() => setSelectedTicker(ticker)}
              >
                <span className="font-bold text-lg pr-2">{ticker}</span>
                <button 
                    onClick={(e) => { e.stopPropagation(); handleRemoveTicker(ticker); }}
                    className="ml-2 w-5 h-5 flex items-center justify-center bg-white text-gray-600 rounded-full hover:bg-red-100 hover:text-red-600 transition"
                    title={`Remove ${ticker}`}
                >
                    &times;
                </button>
              </div>
            )) : (
                <p className="text-gray-500">Add a stock ticker to your watchlist above!</p>
            )}
          </div>
        </div>
        
        {/* Main Content Area: Chart and News */}
        {selectedTicker && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Candlestick Chart - 2/3 width */}
                <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-lg border border-gray-200">
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">{selectedTicker} Price Action</h2>
                    <CandlestickChart data={mockNews[selectedTicker]} ticker={selectedTicker} />
                    <p className="text-sm text-gray-500 mt-4">
                        *Chart shows mock daily Open/High/Low/Close price data (Last 20 days).
                    </p>
                </div>

                {/* News Summary - 1/3 width */}
                <div className="lg:col-span-1 bg-white p-6 rounded-xl shadow-lg border border-gray-200">
                    <h2 className="text-2xl font-bold text-gray-900 mb-4">{selectedTicker} Daily News Summary</h2>
                    
                    <div className={`p-4 rounded-lg border-l-4 ${sentimentClasses} transition-all duration-300 mb-4`}>
                        <h3 className="font-semibold text-sm">Sentiment:</h3>
                        <p className="text-xl font-extrabold">{currentNews.sentiment}</p>
                    </div>

                    <p className="text-gray-700 leading-relaxed">
                        {currentNews.summary}
                    </p>

                    <div className="mt-6 pt-4 border-t border-gray-200">
                        <h3 className="text-lg font-semibold text-gray-800 mb-2">Beginner Guidance</h3>
                        <p className="text-sm text-gray-600 italic">
                            The news summary helps you understand the *why* behind the chart movements. For example, a "Positive" news event combined with a strong green candle suggests good momentum. A "Negative" event on a red candle confirms selling pressure.
                        </p>
                    </div>
                </div>
            </div>
        )}
      </div>
    </div>
  );
};

export default App;
