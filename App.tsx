
import React, { useState, useCallback, useMemo } from 'react';
import { Word, PracticeItem, PracticeType, WordStatus } from './types';
import { useLocalStorage } from './hooks/useLocalStorage';
import { fetchWordDetails } from './services/geminiService';
import { WordInputForm } from './components/WordInputForm';
import { WordList } from './components/WordList';
import { PracticeView } from './components/PracticeView';
import { WordDetailsCard } from './components/WordDetailsCard';
import { SparklesIcon } from './components/icons/SparklesIcon';

const App: React.FC = () => {
  const [words, setWords] = useLocalStorage<Word[]>('vocab-words', []);
  const [practiceItem, setPracticeItem] = useState<PracticeItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const learningWords = useMemo(() => words.filter(w => w.status === WordStatus.Learning), [words]);

  const handleAddWord = useCallback(async (wordText: string) => {
    const trimmedWord = wordText.trim().toLowerCase();
    if (!trimmedWord) {
      setError("Word cannot be empty.");
      return;
    }
    if (words.some(w => w.text.toLowerCase() === trimmedWord)) {
      setError("This word is already in your list.");
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const details = await fetchWordDetails(trimmedWord);
      const newWord: Word = {
        id: Date.now().toString(),
        text: trimmedWord,
        status: WordStatus.Learning,
        ...details,
      };
      setWords(prevWords => [newWord, ...prevWords]);
    } catch (err) {
      setError("Could not fetch details for this word. Please try again.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [words, setWords]);

  const handleDeleteWord = useCallback((wordId: string) => {
    setWords(prevWords => prevWords.filter(w => w.id !== wordId));
    if (practiceItem?.word.id === wordId) {
      setPracticeItem(null);
    }
  }, [setWords, practiceItem]);

  const handleToggleStatus = useCallback((wordId: string) => {
    setWords(prevWords =>
      prevWords.map(w =>
        w.id === wordId
          ? { ...w, status: w.status === WordStatus.Learning ? WordStatus.Mastered : WordStatus.Learning }
          : w
      )
    );
  }, [setWords]);

  const generatePracticeItem = useCallback(() => {
    if (learningWords.length === 0) {
      setPracticeItem(null);
      return;
    }
    const wordToPractice = learningWords[Math.floor(Math.random() * learningWords.length)];
    const practiceType = Math.random() > 0.5 ? PracticeType.Definition : PracticeType.SentenceCompletion;
    
    let question = '';
    if (practiceType === PracticeType.Definition) {
      question = wordToPractice.definition;
    } else {
      const regex = new RegExp(`\\b${wordToPractice.text}\\b`, 'gi');
      question = wordToPractice.example.replace(regex, '______');
    }

    setPracticeItem({
      word: wordToPractice,
      type: practiceType,
      question,
      answer: wordToPractice.text
    });
  }, [learningWords]);

  const handleStartPractice = useCallback(() => {
    generatePracticeItem();
  }, [generatePracticeItem]);

  const handleNextPractice = useCallback(() => {
    generatePracticeItem();
  }, [generatePracticeItem]);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col md:flex-row p-4 sm:p-6 lg:p-8 gap-8 font-sans">
      <aside className="md:w-1/3 lg:w-1/4 flex flex-col gap-6">
        <header className="flex items-center gap-3">
            <div className="bg-sky-500/20 p-2 rounded-lg">
                <SparklesIcon className="w-8 h-8 text-sky-400" />
            </div>
            <h1 className="text-3xl font-bold text-slate-50">Vocab Builder</h1>
        </header>
        <WordInputForm onAddWord={handleAddWord} isLoading={isLoading} />
        {error && <p className="text-red-400 text-sm">{error}</p>}
        <WordList 
          words={words} 
          onDelete={handleDeleteWord}
          onToggleStatus={handleToggleStatus}
          onSelectWord={word => setPracticeItem({ ...practiceItem, word } as PracticeItem)}
          activeWordId={practiceItem?.word.id}
        />
      </aside>

      <main className="flex-1 bg-slate-800/50 rounded-2xl p-6 md:p-8 flex flex-col items-center justify-center transition-all duration-300">
        {practiceItem ? (
          <div className="w-full max-w-2xl flex flex-col gap-6">
            <h2 className="text-2xl font-bold text-center text-sky-400">Practice Time!</h2>
            <PracticeView 
              key={practiceItem.word.id + practiceItem.type}
              item={practiceItem} 
              onNext={handleNextPractice} 
            />
            <WordDetailsCard word={practiceItem.word} />
          </div>
        ) : (
          <div className="text-center">
            <h2 className="text-3xl font-bold mb-4">Welcome!</h2>
            <p className="text-slate-400 mb-8">Add a word to get started, or click below to practice.</p>
            {learningWords.length > 0 ? (
               <button 
                  onClick={handleStartPractice}
                  className="bg-sky-500 text-white font-bold py-3 px-6 rounded-lg hover:bg-sky-600 transition-colors flex items-center gap-2 mx-auto"
                >
                  <SparklesIcon className="w-5 h-5" />
                  Start Practicing ({learningWords.length} words)
                </button>
            ) : (
              <p className="text-slate-500">Add some words with "learning" status to start practicing.</p>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
