import React, { useEffect, useRef, useState } from 'react';
import { MillionaireGame } from './millionaireGame';
import { MoneyLadder } from './MoneyLadder';
import type { Question } from '../../types/game-types';

export const MillionaireView: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<MillionaireGame | null>(null);
  
  const [currentStep, setCurrentStep] = useState(0);
  const [hasLost, setHasLost] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isValidating, setIsValidating] = useState(false); // Track answer verification state
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [aiExplanation, setAiExplanation] = useState<string | null>(null); // Store AI explanation

  const MAX_QUESTIONS = 15;
  const isGameWon = currentStep >= MAX_QUESTIONS;

  // 1. Fetch AI Question from Backend
  const fetchAIQuestion = async (step: number) => {
    setIsLoading(true);
    setAiExplanation(null);
    try {
      const token = localStorage.getItem('token'); 
      const response = await fetch('http://localhost:5000/api/v1/games/millionaire/question', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          currentStep: step,
          subject: 'mixed',
          keyStage: 'ks2'
        })
      });

      if (!response.ok) throw new Error('Failed to fetch AI question');

      const data = await response.json();
      setCurrentQuestion(data);
    } catch (error) {
      console.error("AI Question Error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (canvasRef.current) {
      const game = new MillionaireGame(canvasRef.current, (step, lost) => {
        setCurrentStep(step);
        setHasLost(lost);
      });
      gameRef.current = game;

      fetchAIQuestion(0);

      return () => {
        game.destroy();
      };
    }
  }, []);

  // 2. Save Game Result to Database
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
      const token = localStorage.getItem('token');
      await fetch('http://localhost:5000/api/v1/games/results', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      console.log("Successfully saved game result:", payload);
    } catch (error) {
      console.error("Failed to save game result", error);
    }
  };

  // 3. Validate Answer with Real-Time AI
  const handleOptionClick = async (selectedIndex: number) => {
    if (!currentQuestion || hasLost || isGameWon || isLoading || isValidating) return;

    const selectedOptionText = currentQuestion.options[selectedIndex];
    setIsValidating(true);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/v1/games/millionaire/validate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          question: currentQuestion.question,
          selectedOption: selectedOptionText
        })
      });

      if (!response.ok) throw new Error('Failed to validate answer');

      const result = await response.json();
      setAiExplanation(result.explanation);

      if (!result.isCorrect) {
        setIsValidating(false);
        if (gameRef.current) gameRef.current.submitAnswer(false);
        submitGameResult(currentStep);
      } else {
        // Switch immediately to loading state so the old question never flashes back
        setIsLoading(true);
        setIsValidating(false);

        setTimeout(() => {
          if (gameRef.current) gameRef.current.submitAnswer(true);
          
          const nextStep = currentStep + 1;
          if (nextStep >= MAX_QUESTIONS) {
            setIsLoading(false);
            submitGameResult(nextStep);
          } else {
            fetchAIQuestion(nextStep);
          }
        }, 1500);
      }
    } catch (error) {
      console.error("Validation Error:", error);
      setIsValidating(false);
    }
  };

  const handleResetGame = () => {
    setHasLost(false);
    setCurrentStep(0);
    setCurrentQuestion(null);
    setAiExplanation(null);
    if (gameRef.current) {
      gameRef.current.reset();
    }
    fetchAIQuestion(0);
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
                  Game Over!
              </div>
              {aiExplanation && (
                <div style={{ color: '#9ca3af', fontSize: '1rem', textAlign: 'center', maxWidth: '600px', fontStyle: 'italic' }}>
                  "{aiExplanation}"
                </div>
              )}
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
                  Try Again
              </button>
            </div>
          )}

          {isGameWon && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
              <div style={{ color: '#4aff4a', fontSize: '2rem', textAlign: 'center', fontWeight: 'bold' }}>
                  Congratulations! You are a Virtual Millionaire!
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
                  Play Again
              </button>
            </div>
          )}

          {(isLoading || isValidating) && !hasLost && !isGameWon && (
            <div style={{ color: '#aa3bff', fontSize: '1.5rem', textAlign: 'center', fontWeight: 'bold', fontStyle: 'italic' }}>
                {isValidating ? "Validating answer with AI..." : "The AI Quizmaster is generating your next question..."}
            </div>
          )}

          {!isLoading && !isValidating && !hasLost && !isGameWon && currentQuestion && (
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
                      cursor: (isLoading || isValidating) ? 'not-allowed' : 'pointer',
                      fontSize: '1rem',
                      textAlign: 'left',
                      transition: 'all 0.2s'
                    }}
                    onMouseEnter={(e) => {
                      if (!isLoading && !isValidating) {
                        e.currentTarget.style.borderColor = '#aa3bff';
                        e.currentTarget.style.color = '#aa3bff';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isLoading && !isValidating) {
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