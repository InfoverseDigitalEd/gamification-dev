import React, { useEffect, useRef, useState } from 'react';
import { MillionaireGame } from './millionaireGame';
import { MoneyLadder } from './MoneyLadder';
import type { Question } from '../../types/game-types'; // Import your TypeScript interface

export const MillionaireView: React.FC = () => {
  const [gameStats, setGameStats] = useState<{ newStreak: number; leaderboardPosition: number | null } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<MillionaireGame | null>(null);

  const [currentStep, setCurrentStep] = useState(0);
  const [hasLost, setHasLost] = useState(false);
  const [isLoading, setIsLoading] = useState(true); // Start true to load the first question
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null); // Dynamic state

  const MAX_QUESTIONS = 15; // Matches the 15 steps in your MoneyLadder
  const isGameWon = currentStep >= MAX_QUESTIONS;

  // 1. Fetch from the AI Quizmaster Endpoint
  const fetchAIQuestion = async (step: number) => {
    setIsLoading(true);
    try {
      // Assuming you store your auth token in localStorage. Update this if you use cookies or context!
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
      console.error("AI Error:", error);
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

      // Fetch the very first question when the component mounts
      fetchAIQuestion(0);

      return () => {
        game.destroy();
      };
    }
  }, []);

  // 2. Fetch to save the GameResult Endpoint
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
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const response = await fetch(`${API_URL}/api/v1/games/results`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        const data = await response.json();
        console.log("Successfully saved game result:", data);

        // Save to backend's calculated streak and rank to display to user
        setGameStats({
          newStreak: data.newStreak,
          leaderboardPosition: data.leaderboardPosition
        });
      }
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

        const nextStep = currentStep + 1;
        if (nextStep >= MAX_QUESTIONS) {
          setIsLoading(false);
          submitGameResult(nextStep); // Player won! Save results.
        } else {
          fetchAIQuestion(nextStep); // Fetch the next question!
        }
      }, 1500);
    }
  };

  const handleResetGame = () => {
    setHasLost(false);
    setCurrentStep(0);
    setCurrentQuestion(null);
    setGameStats(null);

    if (gameRef.current) {
      gameRef.current.reset();
    }
    // Fetch a brand new starting question
    fetchAIQuestion(0);
  };

  // The JSX block remains exactly the same!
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
                Game Over! Try Again.
              </div>

              {/* Display the stats if they were returned from the backend */}
              {gameStats && (
                <div style={{ color: '#f3f4f6', fontSize: '1.2rem', textAlign: 'center', marginBottom: '1rem' }}>
                  🔥 Current Streak: {gameStats.newStreak} days <br />
                  🏆 Weekly Rank: {gameStats.leaderboardPosition ? `#${gameStats.leaderboardPosition}` : 'Unrnked'}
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

          {isLoading && !hasLost && !isGameWon && (
            <div style={{ color: '#aa3bff', fontSize: '1.5rem', textAlign: 'center', fontWeight: 'bold', fontStyle: 'italic' }}>
              The AI Quizmaster is generating your next question...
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
