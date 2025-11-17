import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, ChevronRight, ChevronLeft, Zap, Info, TrendingUp, Binary, Activity, Database, Network, Dna, MessageSquare, Settings2 } from 'lucide-react';

const HuffmanSimulator = () => {
  const [activeTab, setActiveTab] = useState('text');
  const [customInput, setCustomInput] = useState('');
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1000);
  const [huffmanTree, setHuffmanTree] = useState(null);
  const [frequencies, setFrequencies] = useState({});
  const [codes, setCodes] = useState({});
  const [steps, setSteps] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [showTree, setShowTree] = useState(true);
  const [showEntropy, setShowEntropy] = useState(true);
  const [highlightedChar, setHighlightedChar] = useState(null);
  const intervalRef = useRef(null);

  const scenarios = {
    text: {
      name: 'Text Message',
      icon: MessageSquare,
      data: 'HELLO WORLD',
      description: 'Common text compression like in ZIP files'
    },
    dna: {
      name: 'DNA Sequence',
      icon: Dna,
      data: 'AATCCGTAGCTAAGTCGAT',
      description: 'Bioinformatics data compression'
    },
    logs: {
      name: 'Server Logs',
      icon: Database,
      data: 'ERROR:AUTH:ERROR:SUCCESS:ERROR',
      description: 'Log file compression for storage'
    },
    network: {
      name: 'Network Packets',
      icon: Network,
      data: 'ABABCDCDEFEFGHGH',
      description: 'Network protocol optimization'
    },
    custom: {
      name: 'Custom Input',
      icon: Settings2,
      data: '',
      description: 'Enter your own text to compress'
    }
  };

  const inputData = activeTab === 'custom' ? customInput : scenarios[activeTab].data;

  class HuffmanNode {
    constructor(char, freq, left = null, right = null) {
      this.char = char;
      this.freq = freq;
      this.left = left;
      this.right = right;
    }
  }

  const buildHuffmanTree = (text) => {
    if (!text) return { tree: null, steps: [], frequencies: {} };

    const freq = {};
    for (let char of text) {
      freq[char] = (freq[char] || 0) + 1;
    }

    const steps = [];
    const nodes = Object.entries(freq).map(([char, f]) => new HuffmanNode(char, f));
    steps.push({ action: 'initial', nodes: [...nodes], description: 'Create leaf nodes for each character' });

    const pq = [...nodes].sort((a, b) => a.freq - b.freq);

    while (pq.length > 1) {
      const left = pq.shift();
      const right = pq.shift();
      const parent = new HuffmanNode(null, left.freq + right.freq, left, right);
      
      steps.push({
        action: 'merge',
        left,
        right,
        parent,
        remaining: [...pq],
        description: `Merge nodes (${left.char || 'internal'}:${left.freq}) and (${right.char || 'internal'}:${right.freq})`
      });

      pq.push(parent);
      pq.sort((a, b) => a.freq - b.freq);
    }

    return { tree: pq[0], steps, frequencies: freq };
  };

  const generateCodes = (node, code = '', codes = {}) => {
    if (!node) return codes;
    if (node.char !== null) {
      codes[node.char] = code || '0';
      return codes;
    }
    generateCodes(node.left, code + '0', codes);
    generateCodes(node.right, code + '1', codes);
    return codes;
  };

  const calculateMetrics = (text, frequencies, codes) => {
    if (!text || Object.keys(codes).length === 0) return null;

    const total = text.length;
    const probabilities = {};
    
    for (let char in frequencies) {
      probabilities[char] = frequencies[char] / total;
    }

    let entropy = 0;
    const entropySteps = [];
    for (let char in probabilities) {
      const p = probabilities[char];
      const info = -Math.log2(p);
      const contribution = p * info;
      entropy += contribution;
      entropySteps.push({ char, p, info, contribution });
    }

    let avgCodeLength = 0;
    for (let char in codes) {
      avgCodeLength += probabilities[char] * codes[char].length;
    }

    const efficiency = (entropy / avgCodeLength) * 100;
    const redundancy = avgCodeLength - entropy;
    const originalBits = text.length * 8;
    const compressedBits = text.split('').reduce((sum, char) => sum + codes[char].length, 0);
    const compressionRatio = ((originalBits - compressedBits) / originalBits) * 100;

    return {
      entropy: entropy.toFixed(4),
      avgCodeLength: avgCodeLength.toFixed(4),
      efficiency: efficiency.toFixed(2),
      redundancy: redundancy.toFixed(4),
      originalBits,
      compressedBits,
      compressionRatio: compressionRatio.toFixed(2),
      bitsSaved: originalBits - compressedBits,
      probabilities,
      entropySteps
    };
  };

  useEffect(() => {
    if (inputData) {
      const { tree, steps: buildSteps, frequencies: freq } = buildHuffmanTree(inputData);
      setHuffmanTree(tree);
      setSteps(buildSteps);
      setFrequencies(freq);
      setCurrentStep(0);
      setIsPlaying(false);
      
      if (tree) {
        const generatedCodes = generateCodes(tree);
        setCodes(generatedCodes);
        const calculatedMetrics = calculateMetrics(inputData, freq, generatedCodes);
        setMetrics(calculatedMetrics);
      }
    }
  }, [inputData]);

  useEffect(() => {
    if (isPlaying && currentStep < steps.length - 1) {
      intervalRef.current = setInterval(() => {
        setCurrentStep(prev => {
          if (prev >= steps.length - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, speed);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isPlaying, currentStep, steps.length, speed]);

  const TreeNode = ({ node, x, y, code = '', level = 0 }) => {
    if (!node) return null;
    
    const nodeRadius = 25;
    const verticalGap = 80;
    const horizontalGap = Math.max(30, 200 / (level + 1));
    
    const leftX = x - horizontalGap;
    const leftY = y + verticalGap;
    const rightX = x + horizontalGap;
    const rightY = y + verticalGap;

    const isLeaf = node.char !== null;
    const isHighlighted = highlightedChar === node.char;

    return (
      <g>
        {node.left && (
          <>
            <line x1={x} y1={y} x2={leftX} y2={leftY} stroke="#60a5fa" strokeWidth="2" />
            <text x={(x + leftX) / 2 - 10} y={(y + leftY) / 2} fill="#93c5fd" fontSize="12">0</text>
            <TreeNode node={node.left} x={leftX} y={leftY} code={code + '0'} level={level + 1} />
          </>
        )}
        {node.right && (
          <>
            <line x1={x} y1={y} x2={rightX} y2={rightY} stroke="#f472b6" strokeWidth="2" />
            <text x={(x + rightX) / 2 + 10} y={(y + rightY) / 2} fill="#f9a8d4" fontSize="12">1</text>
            <TreeNode node={node.right} x={rightX} y={rightY} code={code + '1'} level={level + 1} />
          </>
        )}
        <circle 
          cx={x} 
          cy={y} 
          r={nodeRadius} 
          fill={isLeaf ? (isHighlighted ? '#fbbf24' : '#34d399') : '#8b5cf6'} 
          stroke={isHighlighted ? '#f59e0b' : '#ffffff'} 
          strokeWidth={isHighlighted ? 3 : 2}
          className="transition-all duration-300"
        />
        <text x={x} y={y - 5} textAnchor="middle" fill="white" fontSize="14" fontWeight="bold">
          {node.char || '•'}
        </text>
        <text x={x} y={y + 10} textAnchor="middle" fill="white" fontSize="11">
          {node.freq}
        </text>
      </g>
    );
  };

  const reset = () => {
    setCurrentStep(0);
    setIsPlaying(false);
    setHighlightedChar(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900 text-white p-6">
      <div className="max-w-7xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent mb-3">
            Huffman Coding Simulator
          </h1>
          <p className="text-gray-300 text-lg">Interactive visualization of optimal prefix-free coding algorithm</p>
        </header>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 mb-6 bg-gray-800/50 p-2 rounded-lg backdrop-blur">
          {Object.entries(scenarios).map(([key, scenario]) => {
            const Icon = scenario.icon;
            return (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`flex items-center gap-2 px-4 py-3 rounded-lg transition-all ${
                  activeTab === key
                    ? 'bg-gradient-to-r from-purple-600 to-pink-600 shadow-lg scale-105'
                    : 'bg-gray-700/50 hover:bg-gray-600/50'
                }`}
              >
                <Icon size={18} />
                <span className="font-medium">{scenario.name}</span>
              </button>
            );
          })}
        </div>

        {/* Input Section */}
        <div className="bg-gradient-to-br from-gray-800/80 to-gray-900/80 rounded-xl p-6 mb-6 backdrop-blur border border-gray-700">
          <div className="flex items-start gap-4">
            <Info className="text-blue-400 mt-1 flex-shrink-0" size={24} />
            <div className="flex-1">
              <h3 className="text-xl font-bold mb-2">{scenarios[activeTab].name}</h3>
              <p className="text-gray-400 mb-4">{scenarios[activeTab].description}</p>
              {activeTab === 'custom' ? (
                <input
                  type="text"
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value.toUpperCase())}
                  placeholder="Enter text to compress..."
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              ) : (
                <div className="bg-gray-700/50 rounded-lg p-4 font-mono text-lg text-green-400 border border-gray-600">
                  {inputData}
                </div>
              )}
            </div>
          </div>
        </div>

        {inputData && huffmanTree && (
          <>
            {/* Controls */}
            <div className="bg-gradient-to-r from-purple-800/50 to-pink-800/50 rounded-xl p-6 mb-6 backdrop-blur border border-purple-700">
              <div className="flex flex-wrap items-center gap-4 justify-between">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 px-6 py-3 rounded-lg font-bold flex items-center gap-2 transition-all shadow-lg hover:scale-105"
                  >
                    {isPlaying ? <Pause size={20} /> : <Play size={20} />}
                    {isPlaying ? 'Pause' : 'Play'}
                  </button>
                  <button
                    onClick={reset}
                    className="bg-gray-700 hover:bg-gray-600 px-6 py-3 rounded-lg font-bold flex items-center gap-2 transition-all"
                  >
                    <RotateCcw size={20} />
                    Reset
                  </button>
                  <button
                    onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
                    disabled={currentStep === 0}
                    className="bg-gray-700 hover:bg-gray-600 px-4 py-3 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    onClick={() => setCurrentStep(Math.min(steps.length - 1, currentStep + 1))}
                    disabled={currentStep >= steps.length - 1}
                    className="bg-gray-700 hover:bg-gray-600 px-4 py-3 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    <ChevronRight size={20} />
                  </button>
                </div>
                <div className="flex items-center gap-3">
                  <Zap className="text-yellow-400" size={20} />
                  <span className="text-sm font-medium">Speed:</span>
                  <input
                    type="range"
                    min="200"
                    max="2000"
                    step="200"
                    value={speed}
                    onChange={(e) => setSpeed(Number(e.target.value))}
                    className="w-32"
                  />
                  <span className="text-sm text-gray-300">{(2200 - speed) / 200}x</span>
                </div>
              </div>
              <div className="mt-4">
                <div className="flex justify-between text-sm mb-2">
                  <span>Step {currentStep + 1} of {steps.length}</span>
                  <span className="text-gray-400">{steps[currentStep]?.description}</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Toggle Options */}
            <div className="flex gap-4 mb-6">
              <button
                onClick={() => setShowTree(!showTree)}
                className={`px-4 py-2 rounded-lg transition-all ${showTree ? 'bg-purple-600' : 'bg-gray-700'}`}
              >
                {showTree ? 'Hide' : 'Show'} Tree Visualization
              </button>
              <button
                onClick={() => setShowEntropy(!showEntropy)}
                className={`px-4 py-2 rounded-lg transition-all ${showEntropy ? 'bg-purple-600' : 'bg-gray-700'}`}
              >
                {showEntropy ? 'Hide' : 'Show'} Entropy Calculations
              </button>
            </div>

            {/* Main Content Grid */}
            <div className="grid lg:grid-cols-2 gap-6 mb-6">
              {/* Tree Visualization */}
              {showTree && (
                <div className="bg-gradient-to-br from-gray-800/80 to-purple-900/30 rounded-xl p-6 backdrop-blur border border-gray-700">
                  <h3 className="text-2xl font-bold mb-4 flex items-center gap-2">
                    <Binary className="text-purple-400" />
                    Huffman Tree
                  </h3>
                  <div className="bg-gray-900/50 rounded-lg p-4 overflow-x-auto">
                    <svg width="100%" height="400" viewBox="0 0 800 400">
                      <TreeNode node={huffmanTree} x={400} y={50} />
                    </svg>
                  </div>
                  <div className="mt-4 flex gap-4 text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded-full bg-green-400"></div>
                      <span>Leaf Node</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded-full bg-purple-500"></div>
                      <span>Internal Node</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Frequency Analysis */}
              <div className="bg-gradient-to-br from-gray-800/80 to-blue-900/30 rounded-xl p-6 backdrop-blur border border-gray-700">
                <h3 className="text-2xl font-bold mb-4 flex items-center gap-2">
                  <Activity className="text-blue-400" />
                  Character Frequencies
                </h3>
                <div className="space-y-3">
                  {Object.entries(frequencies)
                    .sort((a, b) => b[1] - a[1])
                    .map(([char, freq]) => {
                      const percentage = (freq / inputData.length) * 100;
                      return (
                        <div key={char} className="bg-gray-900/50 rounded-lg p-3">
                          <div className="flex justify-between mb-2">
                            <span className="font-mono text-lg font-bold text-green-400">{char}</span>
                            <span className="text-gray-300">
                              {freq} ({percentage.toFixed(1)}%)
                            </span>
                          </div>
                          <div className="w-full bg-gray-700 rounded-full h-2">
                            <div
                              className="bg-gradient-to-r from-blue-500 to-cyan-500 h-2 rounded-full transition-all"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>

            {/* Huffman Codes Table */}
            <div className="bg-gradient-to-br from-gray-800/80 to-pink-900/30 rounded-xl p-6 mb-6 backdrop-blur border border-gray-700">
              <h3 className="text-2xl font-bold mb-4 flex items-center gap-2">
                <Binary className="text-pink-400" />
                Generated Huffman Codes
              </h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {Object.entries(codes)
                  .sort((a, b) => a[1].length - b[1].length)
                  .map(([char, code]) => (
                    <div
                      key={char}
                      onMouseEnter={() => setHighlightedChar(char)}
                      onMouseLeave={() => setHighlightedChar(null)}
                      className={`bg-gray-900/50 rounded-lg p-4 cursor-pointer transition-all hover:scale-105 ${
                        highlightedChar === char ? 'ring-2 ring-yellow-400 bg-yellow-900/20' : ''
                      }`}
                    >
                      <div className="text-3xl font-bold text-center text-green-400 mb-2">{char}</div>
                      <div className="text-center font-mono text-sm text-blue-400 mb-1">{code}</div>
                      <div className="text-center text-xs text-gray-400">{code.length} bits</div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Entropy Calculations */}
            {showEntropy && metrics && (
              <div className="bg-gradient-to-br from-gray-800/80 to-green-900/30 rounded-xl p-6 mb-6 backdrop-blur border border-gray-700">
                <h3 className="text-2xl font-bold mb-4 flex items-center gap-2">
                  <TrendingUp className="text-green-400" />
                  Shannon Entropy Analysis
                </h3>
                <div className="bg-gray-900/50 rounded-lg p-4 mb-4">
                  <div className="text-center mb-4">
                    <div className="text-lg text-gray-300 mb-2">Shannon Entropy Formula:</div>
                    <div className="font-mono text-xl text-blue-400">H = -Σ p(x) × log₂(p(x))</div>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-700">
                        <th className="text-left p-3">Symbol</th>
                        <th className="text-left p-3">Frequency</th>
                        <th className="text-left p-3">Probability p(x)</th>
                        <th className="text-left p-3">-log₂(p(x))</th>
                        <th className="text-left p-3">p(x) × log₂(p(x))</th>
                      </tr>
                    </thead>
                    <tbody>
                      {metrics.entropySteps.map(({ char, p, info, contribution }) => (
                        <tr key={char} className="border-b border-gray-800 hover:bg-gray-800/50">
                          <td className="p-3 font-mono font-bold text-green-400">{char}</td>
                          <td className="p-3">{frequencies[char]}</td>
                          <td className="p-3">{p.toFixed(4)}</td>
                          <td className="p-3 text-blue-400">{info.toFixed(4)}</td>
                          <td className="p-3 text-purple-400">{contribution.toFixed(4)}</td>
                        </tr>
                      ))}
                      <tr className="font-bold bg-gray-800">
                        <td colSpan="4" className="p-3 text-right">Total Entropy (H):</td>
                        <td className="p-3 text-yellow-400">{metrics.entropy} bits</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Metrics Dashboard */}
            {metrics && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
                <div className="bg-gradient-to-br from-blue-600/20 to-blue-800/20 rounded-xl p-6 backdrop-blur border border-blue-700">
                  <div className="text-blue-400 text-sm font-medium mb-2">Entropy (H)</div>
                  <div className="text-3xl font-bold mb-1">{metrics.entropy}</div>
                  <div className="text-xs text-gray-400">bits/symbol (theoretical min)</div>
                </div>
                <div className="bg-gradient-to-br from-purple-600/20 to-purple-800/20 rounded-xl p-6 backdrop-blur border border-purple-700">
                  <div className="text-purple-400 text-sm font-medium mb-2">Avg Code Length (L)</div>
                  <div className="text-3xl font-bold mb-1">{metrics.avgCodeLength}</div>
                  <div className="text-xs text-gray-400">bits/symbol (actual)</div>
                </div>
                <div className="bg-gradient-to-br from-green-600/20 to-green-800/20 rounded-xl p-6 backdrop-blur border border-green-700">
                  <div className="text-green-400 text-sm font-medium mb-2">Efficiency</div>
                  <div className="text-3xl font-bold mb-1">{metrics.efficiency}%</div>
                  <div className="text-xs text-gray-400">H / L × 100%</div>
                </div>
                <div className="bg-gradient-to-br from-pink-600/20 to-pink-800/20 rounded-xl p-6 backdrop-blur border border-pink-700">
                  <div className="text-pink-400 text-sm font-medium mb-2">Redundancy</div>
                  <div className="text-3xl font-bold mb-1">{metrics.redundancy}</div>
                  <div className="text-xs text-gray-400">L - H bits/symbol</div>
                </div>
              </div>
            )}

            {/* Compression Stats */}
            {metrics && (
              <div className="bg-gradient-to-br from-gray-800/80 to-orange-900/30 rounded-xl p-6 backdrop-blur border border-gray-700">
                <h3 className="text-2xl font-bold mb-6 flex items-center gap-2">
                  <Database className="text-orange-400" />
                  Compression Statistics
                </h3>
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center p-3 bg-gray-900/50 rounded-lg">
                        <span className="text-gray-300">Original Size:</span>
                        <span className="font-bold text-red-400">{metrics.originalBits} bits</span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-gray-900/50 rounded-lg">
                        <span className="text-gray-300">Compressed Size:</span>
                        <span className="font-bold text-green-400">{metrics.compressedBits} bits</span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-gray-900/50 rounded-lg">
                        <span className="text-gray-300">Bits Saved:</span>
                        <span className="font-bold text-blue-400">{metrics.bitsSaved} bits</span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-gradient-to-r from-purple-900/50 to-pink-900/50 rounded-lg border border-purple-600">
                        <span className="text-gray-300 font-bold">Compression Ratio:</span>
                        <span className="font-bold text-2xl text-yellow-400">{metrics.compressionRatio}%</span>
                      </div>
                    </div>
                  </div>
                  <div>
                    <div className="bg-gray-900/50 rounded-lg p-4 mb-4">
                      <h4 className="font-bold mb-3 text-center">Performance vs Theory</h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span>Shannon's Limit:</span>
                          <span className="text-blue-400">{metrics.entropy} bits/symbol</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Huffman's Actual:</span>
                          <span className="text-purple-400">{metrics.avgCodeLength} bits/symbol</span>
                        </div>
                        <div className="flex justify-between font-bold">
                          <span>Optimality:</span>
                          <span className="text-green-400">{metrics.efficiency}% of theoretical</span>
                        </div>
                      </div>
                    </div>
                    <div className="bg-gradient-to-r from-blue-900/30 to-purple-900/30 rounded-lg p-4 border border-blue-600">
                      <div className="text-xs text-gray-300 mb-2">
                        <strong>Why Huffman is Optimal:</strong> Huffman coding produces the shortest possible prefix-free code. 
                        The efficiency shows how close we are to Shannon's theoretical entropy limit. 
                        Values near 100% indicate optimal compression for this data.
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Real-World Applications */}
            <div className="bg-gradient-to-br from-gray-800/80 to-indigo-900/30 rounded-xl p-6 mt-6 backdrop-blur border border-gray-700">
              <h3 className="text-2xl font-bold mb-4 flex items-center gap-2">
                <Zap className="text-yellow-400" />
                Real-World Applications
              </h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-gray-900/50 rounded-lg p-4 hover:bg-gray-800/50 transition-all">
                  <div className="text-3xl mb-2">🗜️</div>
                  <div className="font-bold mb-1">ZIP Compression</div>
                  <div className="text-sm text-gray-400">DEFLATE algorithm uses Huffman coding for file compression</div>
                </div>
                <div className="bg-gray-900/50 rounded-lg p-4 hover:bg-gray-800/50 transition-all">
                  <div className="text-3xl mb-2">🖼️</div>
                  <div className="font-bold mb-1">JPEG Images</div>
                  <div className="text-sm text-gray-400">Huffman encoding compresses DCT coefficients in JPEG</div>
                </div>
                <div className="bg-gray-900/50 rounded-lg p-4 hover:bg-gray-800/50 transition-all">
                  <div className="text-3xl mb-2">🎵</div>
                  <div className="font-bold mb-1">MP3 Audio</div>
                  <div className="text-sm text-gray-400">Used in Layer III audio compression algorithm</div>
                </div>
                <div className="bg-gray-900/50 rounded-lg p-4 hover:bg-gray-800/50 transition-all">
                  <div className="text-3xl mb-2">📡</div>
                  <div className="font-bold mb-1">Network Protocols</div>
                  <div className="text-sm text-gray-400">HTTP/2 uses HPACK with Huffman for header compression</div>
                </div>
              </div>
            </div>

            {/* Algorithm Explanation */}
            <div className="bg-gradient-to-br from-gray-800/80 to-cyan-900/30 rounded-xl p-6 mt-6 backdrop-blur border border-gray-700">
              <h3 className="text-2xl font-bold mb-4 flex items-center gap-2">
                <Info className="text-cyan-400" />
                How Huffman Coding Works
              </h3>
              <div className="space-y-4 text-gray-300">
                <div className="bg-gray-900/50 rounded-lg p-4">
                  <div className="font-bold text-lg mb-2 text-blue-400">1. Calculate Frequencies</div>
                  <p className="text-sm">Count how many times each character appears in the input data. Characters that appear more frequently will get shorter codes.</p>
                </div>
                <div className="bg-gray-900/50 rounded-lg p-4">
                  <div className="font-bold text-lg mb-2 text-purple-400">2. Build Priority Queue</div>
                  <p className="text-sm">Create a leaf node for each character and add them to a priority queue, sorted by frequency (lowest first).</p>
                </div>
                <div className="bg-gray-900/50 rounded-lg p-4">
                  <div className="font-bold text-lg mb-2 text-pink-400">3. Construct Huffman Tree</div>
                  <p className="text-sm">Repeatedly remove the two nodes with lowest frequency, create a parent node with their combined frequency, and add back to queue. Continue until one node remains (the root).</p>
                </div>
                <div className="bg-gray-900/50 rounded-lg p-4">
                  <div className="font-bold text-lg mb-2 text-green-400">4. Generate Codes</div>
                  <p className="text-sm">Traverse the tree from root to each leaf. Assign '0' for left branches and '1' for right branches. The path to each leaf becomes that character's code.</p>
                </div>
                <div className="bg-gray-900/50 rounded-lg p-4">
                  <div className="font-bold text-lg mb-2 text-yellow-400">5. Encode Data</div>
                  <p className="text-sm">Replace each character in the original data with its Huffman code. More frequent characters use fewer bits, achieving compression.</p>
                </div>
              </div>
              <div className="mt-6 bg-gradient-to-r from-cyan-900/30 to-blue-900/30 rounded-lg p-4 border border-cyan-600">
                <div className="flex items-start gap-3">
                  <TrendingUp className="text-cyan-400 flex-shrink-0 mt-1" size={20} />
                  <div className="text-sm">
                    <strong className="text-cyan-400">Time Complexity:</strong> O(n log n) where n is the number of unique characters. 
                    Building the tree requires sorting and merging nodes in a priority queue.
                    <br /><br />
                    <strong className="text-cyan-400">Space Complexity:</strong> O(n) for storing the tree and codes.
                    <br /><br />
                    <strong className="text-cyan-400">Key Property:</strong> Huffman codes are <em>prefix-free</em>, meaning no code is a prefix of another. 
                    This allows unambiguous decoding without delimiters.
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {!inputData && (
          <div className="text-center py-20">
            <Binary className="mx-auto mb-4 text-gray-600" size={64} />
            <p className="text-xl text-gray-400">Select a scenario or enter custom input to begin</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default HuffmanSimulator;