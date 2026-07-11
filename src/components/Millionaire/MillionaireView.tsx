import React, { useEffect, useRef, useState } from 'react';
import { MillionaireGame } from './millionaireGame';
import { MoneyLadder } from './MoneyLadder';
import { MOCK_QUESTIONS } from './question';

export const MillionaireView: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<MillionaireGame | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [hasLost, setHasLost] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (canvasRef.current) {
      const game = new MillionaireGame(canvasRef.current, (step, lost) => {
        setCurrentStep(step);
        setHasLost(lost);
      });
      gameRef.current = game;

      return () => {
        game.destroy();
      };
    }
  }, []);

  const currentQuestion = MOCK_QUESTIONS[currentStep];
  const isGameWon = currentStep >= MOCK_QUESTIONS.length;

  const submitGameResult = async (finalStep: number) => {
    const finalScore = finalStep * 100; 
    const finalXP = finalStep * 10; 

    const payload = {
      gameSlug: 'millionaire-challenge',
      score: finalScore,
      xp: finalXP,
      keyStage: 'ks2', 
      subject: 'mixed'
    };

    try {
      console.log("Submitting to POST /api/v1/games/results:", payload);
    } catch (error) {
      console.error("Failed to save game result", error);
    }
  };

  const handleOptionClick = (selectedIndex: number) => {
    if (!currentQuestion || hasLost || isGameWon || isLoading) return;

    const isCorrect = selectedIndex === currentQuestion.correctAnswerIndex;

    if (!isCorrect) {
      if (gameRef.current) gameRef.current.submitAnswer(false);
      submitGameResult(currentStep);
    } else {
      setIsLoading(true);
      
      setTimeout(() => {
        if (gameRef.current) gameRef.current.submitAnswer(true);
        setIsLoading(false);

        if (currentStep + 1 >= MOCK_QUESTIONS.length) {
          submitGameResult(currentStep + 1);
        }
      }, 1500); 
    }
  };

  const handleResetGame = () => {
    setHasLost(false);
    setCurrentStep(0);
    setIsLoading(false);
    if (gameRef.current) {
      gameRef.current.reset();
    }
  };

  return (
    <div style={{ display: 'flex', width: '100vw', height: '100vh', backgroundColor: '#16171d' }}>
      <div style={{ flex: 1, position: 'relative', display: 'flex', flexDirection: 'column', padding: '2rem' }}>
        
        {/* Excalibur Engine Background Layer */}
        <div style={{ flex: 1, borderRadius: '8px', overflow: 'hidden', border: '1px solid #2e303a' }}>
          <canvas ref={canvasRef} style={{ width: '100%', height: '100%' }} />
        </div>

        {/* Quiz UI Overlay Layer */}
        <div style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', zIndex: 10, minHeight: '200px', justifyContent: 'center' }}>
          
          {hasLost && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
              <div style={{ color: '#ff4a4a', fontSize: '2rem', textAlign: 'center', fontWeight: 'bold' }}>
                💥 Game Over! Try Again.
              </div>
              <button 
                onClick={handleResetGame}
                style={{
                  background: '#aa3bff',
                  color: '#fff',
                  border: 'none',
                  padding: '0.75rem 2rem',
                  borderRadius: '6px',
                  fontSize: '1.1rem',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(170, 59, 255, 0.4)'
                }}
              >
                🔄 Try Again
              </button>
            </div>
          )}

          {isGameWon && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
              <div style={{ color: '#4aff4a', fontSize: '2rem', textAlign: 'center', fontWeight: 'bold' }}>
                🎉 Congratulations! You are a Virtual Millionaire!
              </div>
              <button 
                onClick={handleResetGame}
                style={{
                  background: '#10b981',
                  color: '#fff',
                  border: 'none',
                  padding: '0.75rem 2rem',
                  borderRadius: '6px',
                  fontSize: '1.1rem',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(16, 185, 129, 0.4)'
                }}
              >
                🎮 Play Again
              </button>
            </div>
          )}

          {isLoading && !hasLost && !isGameWon && (
            <div style={{ color: '#aa3bff', fontSize: '1.5rem', textAlign: 'center', fontWeight: 'bold', fontStyle: 'italic' }}>
              🧠 The AI Quizmaster is generating your next question...
            </div>
          )}

          {!isLoading && !hasLost && !isGameWon && currentQuestion && (
            <>
              <div style={{ background: '#1f2028', padding: '1.5rem', borderRadius: '8px', border: '1px solid #2e303a', color: '#f3f4f6', fontSize: '1.25rem', textAlign: 'center' }}>
                {currentQuestion.question}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                {currentQuestion.options.map((option, index) => (
                  <button
                    key={index}
                    onClick={() => handleOptionClick(index)}
                    style={{
                      background: '#1f2028',
                      color: '#9ca3af',
                      border: '1px solid #2e303a',
                      padding: '1rem',
                      borderRadius: '6px',
                      cursor: isLoading ? 'not-allowed' : 'pointer',
                      fontSize: '1rem',
                      textAlign: 'left',
                      transition: 'all 0.2s'
                    }}
                    onMouseEnter={(e) => {
                      if (!isLoading) {
                        e.currentTarget.style.borderColor = '#aa3bff';
                        e.currentTarget.style.color = '#aa3bff';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isLoading) {
                        e.currentTarget.style.borderColor = '#2e303a';
                        e.currentTarget.style.color = '#9ca3af';
                      }
                    }}
                  >
                    <span style={{ color: '#aa3bff', fontWeight: 'bold', marginRight: '0.5rem' }}>
                      {String.fromCharCode(65 + index)}:
                    </span>
                    {option}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
      
      <MoneyLadder currentStep={currentStep} />
    </div>
  );
};