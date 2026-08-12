import React, { useEffect, useRef, useState } from 'react';
import { MillionaireGame } from './millionaireGame';
import { MoneyLadder } from './MoneyLadder';
import type { Question } from '../../types/game-types';
import { Leaderboard } from './Leaderboard';

export const MillionaireView: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<MillionaireGame | null>(null);
  
  // --- STATE MANAGEMENT ---
  const [currentStep, setCurrentStep] = useState(0);
  const [hasLost, setHasLost] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [leaderboardTrigger, setLeaderboardTrigger] = useState(0);

  // Merged States for AI Validation and Uzo-chi's Leaderboard
  const [isValidating, setIsValidating] = useState(false);
  const [aiExplanation, setAiExplanation] = useState<string | null>(null);
const [gameStats, setGameStats] = useState<{ xpEarned: number; newStreak: number; leaderboardPosition: number | null } | null>(null);

  const MAX_QUESTIONS = 15;
  const isGameWon = currentStep >= MAX_QUESTIONS;
  const [currentXP, setCurrentXP] = useState(0);

  // 1. Fetch AI Question from Backend
  const fetchAIQuestion = async (step: number) => {
    setIsLoading(true);
    setCurrentQuestion(null);
    setAiExplanation(null);
    try {
      const token = localStorage.getItem('token'); 
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const response = await fetch(`${API_URL}/api/v1/games/millionaire/question`, {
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

  // 2. Save Game Result to Database (Uzo-chi's XP logic)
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
        setGameStats({
          xpEarned: finalXP,
          newStreak: data.newStreak,
          leaderboardPosition: data.leaderboardPosition
        });
        setLeaderboardTrigger(prev => prev + 1); // Trigger leaderboard refresh
      }
    } catch (error) {
      console.error("Failed to save game result", error);
    }
  };

  // 3. Real-time AI Validation Endpoint
  const handleOptionClick = async (selectedIndex: number) => {
    if (!currentQuestion || hasLost || isGameWon || isLoading || isValidating) return;

    const selectedOptionText = currentQuestion.options[selectedIndex];
    setIsValidating(true);

    try {
      const token = localStorage.getItem('token');
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      
      const response = await fetch(`${API_URL}/api/v1/games/millionaire/validate`, {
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
        if (gameRef.current) gameRef.current.submitAnswer(false);
        submitGameResult(currentStep); 
        setIsValidating(false); // Turn off here for a wrong answer
      } else {
        setCurrentXP((prevXP) => prevXP + 10);

        setTimeout(() => {
          if (gameRef.current) gameRef.current.submitAnswer(true);
          
          const nextStep = currentStep + 1;
          if (nextStep >= MAX_QUESTIONS) {
            submitGameResult(nextStep); 
            setIsValidating(false); // Turn off here if the game is won
          } else {
            fetchAIQuestion(nextStep);
            setIsValidating(false); // Turn off here as fetchAIQuestion takes over with isLoading = true
          }
        }, 1500);
      }
    } catch (error) {
      console.error("Validation Error:", error);
      setIsValidating(false); // Turn off if the network request fails
    }
    
    // NOTE: The 'finally' block has been completely removed!
  };

  const handleResetGame = () => {
    setHasLost(false);
    setCurrentStep(0);
    setCurrentQuestion(null);
    setAiExplanation(null);
    setGameStats(null);
    setCurrentXP(0);
    if (gameRef.current) {
      gameRef.current.reset();
    }
    fetchAIQuestion(0);
  };

  return (
    <div style={{ display: 'flex', width: '100vw', height: '100vh', backgroundColor: '#16171d' }}>
      <div style={{ flex: 1, position: 'relative', display: 'flex', flexDirection: 'column', padding: '2rem' }}>
        
        {/* NEW: Live XP Badge during active gameplay */}
        {!hasLost && !isGameWon && (
          <div style={{ 
            position: 'absolute', 
            top: '2.5rem', 
            right: '2.5rem', 
            background: '#1f2028', 
            padding: '0.5rem 1.5rem', 
            borderRadius: '8px', 
            border: '1px solid #4aff4a',
            color: '#4aff4a',
            fontWeight: 'bold',
            fontSize: '1.25rem',
            boxShadow: '0 4px 10px rgba(74, 255, 74, 0.2)',
            zIndex: 20
          }}>
            ⭐ {currentXP} XP
          </div>
        )}

        {/* Excalibur Engine Background Layer */}
        <div style={{ flex: 1, borderRadius: '8px', overflow: 'hidden', border: '1px solid #2e303a' }}>
          <canvas ref={canvasRef} style={{ width: '100%', height: '100%' }} />
        </div>

        {/* Quiz UI Overlay Layer */}
        <div style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', zIndex: 10, minHeight: '200px', justifyContent: 'center' }}></div>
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
              
              {/* AI Explanation UI */}
              {aiExplanation && (
                <div style={{ color: '#9ca3af', fontSize: '1.1rem', textAlign: 'center', maxWidth: '600px', fontStyle: 'italic', marginBottom: '1rem' }}>
                  "{aiExplanation}"
                </div>
              )}

             {/* Uzo-chi's Leaderboard Stats UI */}
              {gameStats && (
                <div style={{ 
                  background: '#1f2028', 
                  padding: '1.5rem', 
                  borderRadius: '8px', 
                  border: '1px solid #aa3bff',
                  display: 'flex',
                  justifyContent: 'center', 
                  gap: '3rem', 
                  marginTop: '1rem',
                  marginBottom: '1rem'
                }}>
                  {/* COLUMN 1: XP Earned */}
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ color: '#9ca3af', fontSize: '0.9rem' }}>XP Earned</div>
                    <div style={{ color: '#4aff4a', fontSize: '1.5rem', fontWeight: 'bold' }}>+{gameStats.xpEarned}</div>
                  </div>
                  
                  {/* COLUMN 2: Current Streak */}
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ color: '#9ca3af', fontSize: '0.9rem' }}>Current Streak</div>
                    <div style={{ color: '#ffaa00', fontSize: '1.5rem', fontWeight: 'bold' }}>{gameStats.newStreak} 🔥</div>
                  </div>
                  
                  {/* COLUMN 3: Weekly Rank */}
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ color: '#9ca3af', fontSize: '0.9rem' }}>Weekly Rank</div>
                    <div style={{ color: '#aa3bff', fontSize: '1.5rem', fontWeight: 'bold' }}>
                      {gameStats.leaderboardPosition ? `#${gameStats.leaderboardPosition}` : 'Unranked'} 🏆
                    </div>
                  </div>
                </div>
              )}

              <button 
                onClick={handleResetGame}
                style={{
                  background: '#aa3bff', color: '#fff', border: 'none', padding: '0.75rem 2rem',
                  borderRadius: '6px', fontSize: '1.1rem', fontWeight: 'bold', cursor: 'pointer',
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

              {/* Added Stats to the Win screen too! */}
              {gameStats && (
                <div style={{ background: '#1f2028', padding: '1rem 2rem', borderRadius: '8px', border: '1px solid #10b981', display: 'flex', gap: '2rem', marginBottom: '1rem' }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ color: '#9ca3af', fontSize: '0.9rem' }}>Final Streak</div>
                    <div style={{ color: '#ffaa00', fontSize: '1.5rem', fontWeight: 'bold' }}>{gameStats.newStreak} 🔥</div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ color: '#9ca3af', fontSize: '0.9rem' }}>Weekly Rank</div>
                    <div style={{ color: '#10b981', fontSize: '1.5rem', fontWeight: 'bold' }}>
                      {gameStats.leaderboardPosition ? `#${gameStats.leaderboardPosition}` : 'Unranked'} 🏆
                    </div>
                  </div>
                </div>
              )}

              <button 
                onClick={handleResetGame}
                style={{
                  background: '#10b981', color: '#fff', border: 'none', padding: '0.75rem 2rem',
                  borderRadius: '6px', fontSize: '1.1rem', fontWeight: 'bold', cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(16, 185, 129, 0.4)'
                }}
              >
                  Play Again
              </button>
            </div>
          )}

         {/* Combined Loading & Validating Text */}
          {(isLoading || isValidating) && !hasLost && !isGameWon && (
            <div style={{ color: '#aa3bff', fontSize: '1.5rem', textAlign: 'center', fontWeight: 'bold', fontStyle: 'italic' }}>
                {isValidating ? "Validating answer..." : "Generating your next question..."}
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
                      background: '#1f2028', color: '#9ca3af', border: '1px solid #2e303a',
                      padding: '1rem', borderRadius: '6px', fontSize: '1rem', textAlign: 'left',
                      cursor: (isLoading || isValidating) ? 'not-allowed' : 'pointer',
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
      <Leaderboard refreshTrigger={leaderboardTrigger} />
      <MoneyLadder currentStep={hasLost ? Math.max(0, currentStep - 1) : currentStep} />
    </div>
  );
};