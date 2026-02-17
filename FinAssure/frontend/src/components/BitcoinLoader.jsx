import React, { useEffect, useState } from 'react';

const BitcoinLoader = ({ text = "INITIALIZING FINASSURE..." }) => {
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        const intervalTime = 30;
        const totalDuration = 2500;
        const steps = totalDuration / intervalTime;
        const increment = 100 / steps;

        const timer = setInterval(() => {
            setProgress((oldProgress) => {
                const next = oldProgress + increment;
                if (next >= 100) {
                    clearInterval(timer);
                    return 100;
                }
                return next;
            });
        }, intervalTime);

        return () => clearInterval(timer);
    }, []);

    return (
        <div className="fixed inset-0 z-[9999] bg-[#020617] flex flex-col items-center justify-center p-4">
            <style>{`
                @keyframes spin-slow {
                    0% { transform: rotateY(0deg); }
                    100% { transform: rotateY(360deg); }
                }
                @keyframes lens-flare {
                    0%, 100% { opacity: 0; transform: translateX(-100%) scale(0.5); }
                    50% { opacity: 0.6; transform: translateX(100%) scale(1.2); }
                }
                @keyframes bar-shimmer {
                    0% { transform: translateX(-100%); }
                    100% { transform: translateX(100%); }
                }
                .perspective-container {
                    perspective: 1200px;
                }
                .coin-3d {
                    position: relative;
                    width: 140px;
                    height: 140px;
                    transform-style: preserve-3d;
                    animation: spin-slow 5s linear infinite;
                }
                .coin-side {
                    position: absolute;
                    width: 100%;
                    height: 100%;
                    border-radius: 50%;
                    backface-visibility: hidden;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    box-shadow: inset 0 0 40px rgba(0,0,0,0.5), 0 0 50px rgba(234, 179, 8, 0.15);
                }
                .coin-front-gold {
                    background: radial-gradient(circle at 30% 30%, #fef3c7 0%, #fbbf24 40%, #d97706 70%, #92400e 100%);
                    transform: translateZ(6px);
                    border: 4px solid #f59e0b;
                }
                .coin-back-gold {
                    background: radial-gradient(circle at 70% 70%, #fef3c7 0%, #fbbf24 40%, #d97706 70%, #92400e 100%);
                    transform: rotateY(180deg) translateZ(6px);
                    border: 4px solid #f59e0b;
                }
                .coin-edge {
                    position: absolute;
                    width: 100%;
                    height: 100%;
                    background: #92400e;
                    border-radius: 50%;
                    transform: translateZ(0);
                    box-shadow: 0 0 20px rgba(0,0,0,0.8);
                }
                .bitcoin-symbol {
                    font-size: 80px;
                    font-weight: 900;
                    color: #fff;
                    text-shadow: 2px 2px 5px rgba(0,0,0,0.4), 0 0 20px rgba(255,255,255,0.4);
                    filter: drop-shadow(0 0 10px rgba(0,0,0,0.5));
                }
                .specular-glow {
                    position: absolute;
                    inset: 0;
                    background: radial-gradient(circle at 50% 10%, rgba(255,255,255,0.8) 0%, transparent 60%);
                    border-radius: 50%;
                    opacity: 0.3;
                    pointer-events: none;
                }
                .flare-effect {
                    position: absolute;
                    top: 20%;
                    left: 0;
                    width: 100%;
                    height: 20px;
                    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent);
                    filter: blur(8px);
                    animation: lens-flare 2.5s infinite ease-in-out;
                    z-index: 50;
                }
            `}</style>

            {/* Cinematic 3D Coin */}
            <div className="perspective-container mb-16 relative">
                <div className="coin-3d">
                    {/* Multiple Edge Layers for Realistic Thickness */}
                    {[...Array(12)].map((_, i) => (
                        <div
                            key={i}
                            className="absolute inset-0 rounded-full border-2 border-yellow-800/20"
                            style={{
                                transform: `translateZ(${i - 6}px)`,
                                background: 'radial-gradient(circle, #92400e 0%, #451a03 100%)'
                            }}
                        ></div>
                    ))}

                    {/* Front Face */}
                    <div className="coin-side coin-front-gold">
                        <div className="specular-glow"></div>
                        <span className="bitcoin-symbol">₿</span>
                    </div>
                    {/* Back Face */}
                    <div className="coin-side coin-back-gold">
                        <div className="specular-glow" style={{ transform: 'rotate(180deg)' }}></div>
                        <span className="bitcoin-symbol" style={{ transform: 'scaleX(-1)' }}>₿</span>
                    </div>
                </div>
                {/* Visual Lens Flare Overlay */}
                <div className="absolute inset-0 overflow-hidden rounded-full pointer-events-none">
                    <div className="flare-effect"></div>
                </div>
            </div>

            {/* Performance Header */}
            <div className="mb-2 flex items-center gap-4">
                <div className="h-[1px] w-12 bg-gradient-to-r from-transparent to-yellow-500/50"></div>
                <h2 className="text-[10px] font-black text-yellow-500/80 tracking-[0.5em] uppercase">
                    Terminal Core: {text}
                </h2>
                <div className="h-[1px] w-12 bg-gradient-to-l from-transparent to-yellow-500/50"></div>
            </div>

            {/* Professional Progress Engine */}
            <div className="relative group">
                <div className="w-72 h-[2px] bg-slate-900 rounded-full overflow-hidden border border-white/5">
                    <div
                        className="h-full bg-gradient-to-r from-yellow-700 via-yellow-400 to-yellow-700 transition-all duration-300 ease-out shadow-[0_0_15px_rgba(234,179,8,0.4)]"
                        style={{ width: `${progress}%` }}
                    >
                        <div className="absolute inset-0 bg-white/20" style={{ animation: 'bar-shimmer 2s infinite linear' }}></div>
                    </div>
                </div>

                {/* Progress Percentage */}
                <div className="absolute -right-12 top-1/2 -translate-y-1/2 text-[10px] font-mono text-yellow-500/60 tracking-tighter">
                    {Math.round(progress)}%
                </div>
            </div>

            {/* Status Footer */}
            <div className="mt-8 flex flex-col items-center">
                <span className="text-[8px] font-black text-slate-500 tracking-[0.3em] uppercase opacity-50 mb-1">
                    Quantum Encryption Layer Active
                </span>
                <div className="flex gap-1">
                    {[...Array(5)].map((_, i) => (
                        <div
                            key={i}
                            className="w-1 h-1 bg-yellow-500/30 rounded-full animate-pulse"
                            style={{ animationDelay: `${i * 0.2}s` }}
                        ></div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default BitcoinLoader;

