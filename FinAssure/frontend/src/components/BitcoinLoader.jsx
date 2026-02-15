import React, { useEffect, useState } from 'react';
import { Bitcoin } from 'lucide-react';

const BitcoinLoader = ({ text = "INITIALIZING FINASSURE..." }) => {
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        // Target 2.5s duration to match App.js timeout + buffer
        // 2500ms total, update every 25ms = 100 steps
        const intervalTime = 25;
        const steps = 2500 / intervalTime;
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
        <div className="fixed inset-0 z-[9999] bg-[#0B0B0F] flex flex-col items-center justify-center p-4">
            <style>{`
                @keyframes spin-3d {
                    0% { transform: rotateY(0deg); }
                    100% { transform: rotateY(360deg); }
                }
                @keyframes shimmer {
                    0% { transform: translateX(-100%); }
                    100% { transform: translateX(100%); }
                }
                .coin-container {
                    perspective: 1000px;
                }
                .coin {
                    position: relative;
                    transform-style: preserve-3d;
                    animation: spin-3d 3s linear infinite;
                }
                .coin-face {
                    position: absolute;
                    backface-visibility: hidden;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: 50%;
                    box-shadow: 0 0 30px rgba(234, 179, 8, 0.2);
                }
                .coin-front {
                    transform: rotateY(0deg);
                }
                .coin-back {
                    transform: rotateY(180deg);
                }
            `}</style>

            {/* 3D Coin Animation */}
            <div className="coin-container w-24 h-24 mb-12">
                <div className="coin w-full h-full">
                    {/* Front Face */}
                    <div className="coin-face coin-front w-full h-full bg-gradient-to-br from-yellow-300 via-yellow-500 to-yellow-600 border-2 border-yellow-200">
                        <Bitcoin size={48} className="text-white drop-shadow-md" />
                    </div>
                    {/* Back Face */}
                    <div className="coin-face coin-back w-full h-full bg-gradient-to-bl from-yellow-300 via-yellow-500 to-yellow-600 border-2 border-yellow-200">
                        <Bitcoin size={48} className="text-white drop-shadow-md scale-x-[-1]" />
                    </div>
                </div>
            </div>

            {/* Professional Loading Text */}
            <h2 className="text-xs font-light text-slate-400 mb-6 tracking-[0.4em] uppercase font-sans animate-pulse">
                {text}
            </h2>

            {/* Animated Progress Bar */}
            <div className="w-64 h-1 bg-slate-800 rounded-full overflow-hidden relative">
                {/* Progress Fill */}
                <div
                    className="h-full bg-gradient-to-r from-yellow-600 via-yellow-400 to-yellow-600 transition-all duration-75 ease-linear relative shadow-[0_0_10px_rgba(234,179,8,0.5)]"
                    style={{ width: `${progress}%` }}
                >
                    {/* Shimmer Effect */}
                    <div className="absolute inset-0 bg-white/40" style={{ animation: 'shimmer 1.5s infinite linear' }}></div>
                </div>
            </div>

            <div className="mt-3 text-slate-600 font-mono text-[10px] tracking-widest">
                {Math.round(progress)}% ENCRYPTED
            </div>
        </div>
    );
};

export default BitcoinLoader;
