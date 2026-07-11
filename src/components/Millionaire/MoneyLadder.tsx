import React from 'react';

interface MoneyLadderProps {
  currentStep: number;
}

export const MONEY_VALUES = [
  100, 200, 300, 500, 1000, 
  2000, 4000, 8000, 16000, 32000, 
  64000, 125000, 250000, 500000, 1000000
];

export const MoneyLadder: React.FC<MoneyLadderProps> = ({ currentStep }) => {
  return (
    <div style={{ padding: '1rem', borderLeft: '2px solid var(--border)', display: 'flex', flexDirection: 'column-reverse', gap: '0.25rem' }}>
      {MONEY_VALUES.map((amount, index) => {
        const isActive = index === currentStep;
        return (
          <div 
            key={amount} 
            style={{
              padding: '0.5rem',
              borderRadius: '4px',
              backgroundColor: isActive ? 'var(--accent-bg)' : 'transparent',
              border: isActive ? '1px solid var(--accent)' : '1px solid transparent',
              color: isActive ? 'var(--accent)' : 'var(--text)',
              fontWeight: isActive ? 'bold' : 'normal',
              textAlign: 'right'
            }}
          >
            ₦{amount.toLocaleString()}
          </div>
        );
      })}
    </div>
  );
};