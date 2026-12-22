import React, { useState } from 'react';
import { HomeScreen } from './components/HomeScreen';
import { GameBoard } from './components/GameBoard';
import { ResultModal } from './components/ResultModal';
import './App.css';

export default function App() {
  const [phase, setPhase] = useState('home'); // 'home' | 'playing' | 'result'
  const [userId, setUserId] = useState('');
  const [gameKey, setGameKey] = useState(1);
  const [sessionResult, setSessionResult] = useState(null);

  const handleStartGame = (id) => {
    setUserId(id);
    setSessionResult(null);
    setGameKey((k) => k + 1);
    setPhase('playing');
  };

  const handleFinishGame = (result) => {
    setSessionResult(result);
    setPhase('result');
  };

  const handlePlayAgain = () => {
    setSessionResult(null);
    setGameKey((k) => k + 1);
    setPhase('playing');
  };

  const handleBackHome = () => {
    setSessionResult(null);
    setPhase('home');
  };

  return (
    <div className="app-root">
      {phase === 'home' && (
        <HomeScreen initialUserId={userId} onStartGame={handleStartGame} />
      )}

      {phase !== 'home' && (
        <GameBoard
          key={gameKey}
          userId={userId}
          onFinishGame={handleFinishGame}
          onQuitToHome={handleBackHome}
        />
      )}

      {phase === 'result' && sessionResult && (
        <ResultModal
          userId={userId}
          sessionResult={sessionResult}
          onPlayAgain={handlePlayAgain}
          onBackHome={handleBackHome}
        />
      )}
    </div>
  );
}
