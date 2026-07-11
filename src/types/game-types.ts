export interface Question {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctAnswerIndex: number;
}

// Matches the backend game data contract
export interface GameResultPayload {
  gameSlug: string;
  score: number;
  xp: number;
  keyStage: 'ks1' | 'ks2' | 'ks3' | 'ks4';
  subject: string;
}