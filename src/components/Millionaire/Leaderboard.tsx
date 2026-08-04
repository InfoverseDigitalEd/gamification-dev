import React, { useEffect, useState } from 'react';

interface LeaderboardProps {
  refreshTrigger: number;
}

interface LeaderboardEntry {
  userId: string;
  name: string;
  weeklyXp: number;
  allTimeXp: number;
}

export const Leaderboard: React.FC<LeaderboardProps> = ({ refreshTrigger }  ) => {
  const [leaders, setLeaders] = useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
        const response = await fetch(`${API_URL}/api/v1/games/leaderboard`);
        
        if (response.ok) {
          const data = await response.json();
          // The backend returns an ordered array, so the index determines the rank!
          setLeaders(data.leaderboard);
        }
      } catch (error) {
        console.error("Failed to fetch leaderboard", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchLeaderboard();
  }, [refreshTrigger]); // Re-fetch leaderboard when refreshTrigger changes 

  return (
    <div style={{ background: '#16171d', padding: '2rem', borderRadius: '8px', color: '#f3f4f6', maxWidth: '400px', width: '100%', border: '1px solid #2e303a' }}>
      <h2 style={{ textAlign: 'center', color: '#aa3bff', marginBottom: '1.5rem', fontWeight: 'bold' }}>
        🏆 Weekly Top 10
      </h2>
      
      {isLoading ? (
        <div style={{ textAlign: 'center', color: '#9ca3af', fontStyle: 'italic' }}>Loading ranks...</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {leaders.map((player, index) => {
            // Assign medal colors to the top 3 players
            const rankColor = index === 0 ? '#ffaa00' : index === 1 ? '#e5e4e2' : index === 2 ? '#cd7f32' : '#9ca3af';
            
            return (
              <div 
                key={player.userId} 
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#1f2028', padding: '1rem', borderRadius: '6px', border: '1px solid #2e303a' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <span style={{ fontSize: '1.25rem', fontWeight: 'bold', color: rankColor }}>
                    #{index + 1}
                  </span>
                  <span style={{ fontSize: '1.1rem', fontWeight: '500' }}>
                    {player.name}
                  </span>
                </div>
                <div style={{ color: '#4aff4a', fontWeight: 'bold' }}>
                  {player.weeklyXp} XP
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};