"use client";

interface FinanceTreeProps {
    stage: "seed" | "wilted" | "healthy";
    scale: number; // 0.35 - 1
    flowers: number;
    fruits: number;
    fallen: number;
}

// Posisi relatif terhadap pusat kanopi (sebelum diskalakan)
const BLOBS = [
    [0, 0, 55],
    [-45, 25, 40],
    [45, 25, 40],
    [-25, -35, 38],
    [30, -35, 38],
];
const FLOWER_POS = [[-50, 15], [45, 10], [-15, -45], [25, -50], [0, 30], [-60, 40], [60, 38], [5, -15]];
const FRUIT_POS = [[-30, 5], [35, 20], [-5, -30], [20, -20], [-55, 30], [55, 30], [-20, 40], [15, 45], [-40, -20], [45, -15]];
const FALL_START = [[-70, 0], [60, 5], [-30, -20], [20, -30], [-55, 25], [70, 30], [0, 10], [-15, 40], [40, 45], [-45, -10], [30, -5], [10, 20]];

export default function FinanceTree({ stage, scale, flowers, fruits, fallen }: FinanceTreeProps) {
    const wilted = stage === "wilted";
    const leafColors = wilted ? ["#a16207", "#ca8a04", "#92400e"] : ["#15803d", "#22c55e", "#16a34a"];
    const trunkH = 70 + 60 * scale;
    const topY = 300 - trunkH;

    return (
        <div className="w-full max-w-sm mx-auto">
            <style>{`
        @keyframes tree-sway { 0%,100% { transform: rotate(-1.2deg); } 50% { transform: rotate(1.2deg); } }
        @keyframes tree-fall {
          0%   { transform: translate(0, 0) rotate(0deg); opacity: 1; }
          100% { transform: translate(var(--dx), 115px) rotate(220deg); opacity: 0.15; }
        }
        @keyframes tree-grow { from { transform: scale(0.85); opacity: 0; } to { transform: scale(1); opacity: 1; } }
        .tree-sway { transform-origin: 150px 300px; transform-box: view-box; animation: tree-sway 5s ease-in-out infinite; }
        .tree-fall { transform-box: fill-box; transform-origin: center; animation: tree-fall 4.5s ease-in infinite; }
        .tree-grow { transform-origin: 150px 300px; transform-box: view-box; animation: tree-grow .7s ease-out; }
        @media (prefers-reduced-motion: reduce) {
  .finn-float,
  .finn-hop,
  .finn-shadow,
  .finn-f1, .finn-f2, .finn-f3 {
    animation: none;
  }
}
      `}</style>

            <svg viewBox="0 0 300 320" className="w-full h-auto" role="img">
                {/* Tanah */}
                <ellipse cx="150" cy="304" rx="120" ry="12" fill={wilted ? "#a8a29e" : "#84cc16"} opacity="0.35" />
                <ellipse cx="150" cy="302" rx="90" ry="8" fill={wilted ? "#78716c" : "#65a30d"} opacity="0.45" />

                {stage === "seed" ? (
                    <g className="tree-grow">
                        <path d="M150 302 C150 285 150 280 150 272" stroke="#65a30d" strokeWidth="4" fill="none" strokeLinecap="round" />
                        <ellipse cx="141" cy="270" rx="12" ry="7" fill="#22c55e" transform="rotate(-25 141 270)" />
                        <ellipse cx="160" cy="266" rx="12" ry="7" fill="#16a34a" transform="rotate(25 160 266)" />
                    </g>
                ) : (
                    <g key={`${stage}-${scale.toFixed(2)}`} className="tree-grow">
                        <g className="tree-sway">
                            {/* Batang */}
                            <path
                                d={`M142 302 L146 ${topY} L154 ${topY} L158 302 Z`}
                                fill={wilted ? "#78350f" : "#92400e"}
                            />
                            <path d={`M150 ${topY + 25} L128 ${topY + 5}`} stroke={wilted ? "#78350f" : "#92400e"} strokeWidth="4" strokeLinecap="round" />
                            <path d={`M150 ${topY + 40} L172 ${topY + 18}`} stroke={wilted ? "#78350f" : "#92400e"} strokeWidth="4" strokeLinecap="round" />

                            {/* Kanopi */}
                            <g transform={`translate(150 ${topY}) scale(${scale} ${wilted ? scale * 0.8 : scale})`}>
                                {BLOBS.map(([x, y, r], i) => (
                                    <circle key={i} cx={x} cy={y} r={r} fill={leafColors[i % 3]} opacity={wilted ? 0.85 : 1} />
                                ))}

                                {!wilted &&
                                    FRUIT_POS.slice(0, fruits).map(([x, y], i) => (
                                        <g key={`f${i}`}>
                                            <circle cx={x} cy={y} r="6.5" fill="#dc2626" />
                                            <circle cx={x - 2} cy={y - 2} r="1.8" fill="#fecaca" />
                                        </g>
                                    ))}

                                {!wilted &&
                                    FLOWER_POS.slice(0, flowers).map(([x, y], i) => (
                                        <g key={`w${i}`}>
                                            {[0, 72, 144, 216, 288].map((a) => (
                                                <circle key={a} cx={x + 5 * Math.cos((a * Math.PI) / 180)} cy={y + 5 * Math.sin((a * Math.PI) / 180)} r="3.2" fill="#f9a8d4" />
                                            ))}
                                            <circle cx={x} cy={y} r="2.4" fill="#fde047" />
                                        </g>
                                    ))}
                            </g>
                        </g>

                        {/* Daun jatuh: satu per pengeluaran */}
                        {FALL_START.slice(0, fallen).map(([x, y], i) => (
                            <ellipse
                                key={i}
                                className="tree-fall"
                                cx={150 + x * scale}
                                cy={topY + y * scale + 20}
                                rx="6"
                                ry="3.5"
                                fill={wilted ? "#a16207" : "#ca8a04"}
                                style={{
                                    animationDelay: `${(i * 0.55).toFixed(2)}s`,
                                    ["--dx" as any]: `${i % 2 === 0 ? 14 : -14}px`,
                                }}
                            />
                        ))}
                    </g>
                )}
            </svg>
        </div>
    );
}