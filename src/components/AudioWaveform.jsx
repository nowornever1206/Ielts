import React, { useEffect, useState } from 'react';

export default function AudioWaveform({ isActive, isExaminer }) {
  const [barHeights, setBarHeights] = useState(Array(24).fill(8));

  useEffect(() => {
    if (!isActive) {
      setBarHeights(Array(24).fill(8));
      return;
    }

    const interval = setInterval(() => {
      setBarHeights(prev => 
        prev.map(() => {
          // Generate a random height representing speech frequencies
          const min = isExaminer ? 15 : 10;
          const max = isExaminer ? 45 : 35;
          return Math.floor(Math.random() * (max - min + 1)) + min;
        })
      );
    }, 100);

    return () => clearInterval(interval);
  }, [isActive, isExaminer]);

  return (
    <div className="waveform-container" style={{ width: '100%' }}>
      <div style={{ display: 'flex', gap: '4px', alignItems: 'center', height: '100%' }}>
        {barHeights.map((height, index) => (
          <div
            key={index}
            style={{
              width: '4px',
              height: `${height}px`,
              borderRadius: '2px',
              backgroundColor: isExaminer ? 'var(--success)' : 'var(--primary)',
              boxShadow: isExaminer 
                ? '0 0 10px rgba(16, 185, 129, 0.3)' 
                : '0 0 10px rgba(99, 102, 241, 0.3)',
              transition: 'height 0.1s ease-in-out',
            }}
          />
        ))}
      </div>
    </div>
  );
}
