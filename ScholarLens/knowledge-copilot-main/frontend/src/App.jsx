
import { useState, useEffect } from 'react';
import ChatContainer from './components/ChatContainer';
import { fetchModels, checkHealth } from './services/api';

const particles = Array.from({ length: 28 }, (_, index) => ({
  left: `${(index * 37) % 100}%`,
  top: `${(index * 53) % 100}%`,
  delay: `${(index % 7) * -1.1}s`,
  duration: `${6 + (index % 5)}s`,
  size: `${2 + (index % 3)}px`
}));

function App() {
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [currentChatId, setCurrentChatId] = useState('default');

  const [connectionIssue, setConnectionIssue] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  async function initialize() {
    setIsLoading(true);
    setConnectionIssue('');
    setErrorMessage('');
    setIsConnected(false);
    setModels([]);
    setSelectedModel('');

    try {
      // Step 1: Check backend and Ollama health.
      const health = await checkHealth();

      if (health.status === 'error') {
        throw new Error(
          health.error || 'Cannot connect to the backend server.'
        );
      }

      // Step 2: Check Ollama connection.
      if (!health.ollama_connected) {
        setConnectionIssue('ollama');
        setErrorMessage(
          'The backend is running, but it cannot connect to Ollama.'
        );
        return;
      }

      // Step 3: Fetch available models.
      let availableModels;

      try {
        availableModels = await fetchModels();
      } catch (error) {
        setConnectionIssue('models');
        setErrorMessage(error.message);
        return;
      }

      if (!Array.isArray(availableModels) || availableModels.length === 0) {
        setConnectionIssue('models');
        setErrorMessage(
          'No Ollama models are currently available. Please install a model and try again.'
        );
        return;
      }

      // Step 4: Set the default model.
      setModels(availableModels);
      setSelectedModel(availableModels[0].name);
      setIsConnected(true);
    } catch (error) {
      console.error('Failed to initialize ScholarLens:', error);

      setConnectionIssue('backend');
      setErrorMessage(error.message);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    initialize();
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-400">
            Connecting to ScholarLens services...
          </p>
        </div>
      </div>
    );
  }

  if (!isConnected) {
    const errorTitle =
      connectionIssue === 'backend'
        ? 'Backend Connection Failed'
        : connectionIssue === 'ollama'
          ? 'Ollama Connection Failed'
          : 'Model Loading Failed';

    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="glass rounded-2xl p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-8 h-8 text-red-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>

          <h2 className="text-xl font-semibold mb-2">
            {errorTitle}
          </h2>

          <p className="text-red-300 text-sm mb-4 break-words">
            {errorMessage}
          </p>

          <p className="text-gray-400 mb-4">
            Please check the following:
          </p>

          <ul className="text-left text-gray-400 text-sm space-y-3 mb-6">
            <li className="flex items-start gap-2">
              <span className="text-teal-400">•</span>
              Backend server is running on localhost:8000.
            </li>

            <li className="flex items-start gap-2">
              <span className="text-teal-400">•</span>
              Ollama is running on localhost:11434.
            </li>

            <li className="flex items-start gap-2">
              <span className="text-teal-400">•</span>
              At least one Ollama model is installed.
            </li>
          </ul>

          <button
            onClick={initialize}
            disabled={isLoading}
            className="btn-primary px-6 py-2 rounded-lg text-white font-medium disabled:opacity-50"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Fixed background layer - won't affect scroll */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="bg-orb bg-orb-1"></div>
        <div className="bg-orb bg-orb-2"></div>
        <div className="bg-orb bg-orb-3"></div>

        {/* Floating ambient particles */}
        {particles.map((particle, index) => (
          <span
            key={index}
            className="ambient-particle"
            style={{
              left: particle.left,
              top: particle.top,
              width: particle.size,
              height: particle.size,
              animationDelay: particle.delay,
              "--particle-duration": particle.duration
            }}
          />
        ))}

        {/* Decorative atomic structure */}
        <div className="atomic-system">
          <div className="atomic-ring atomic-ring-one"></div>
          <div className="atomic-ring atomic-ring-two"></div>
          <div className="atomic-ring atomic-ring-three"></div>
          <div className="atomic-core"></div>
        </div>
      </div>

      {/* Main content layer */}
      <div className="relative h-full">
        <ChatContainer
          models={models}
          selectedModel={selectedModel}
          onModelChange={setSelectedModel}
          chatId={currentChatId}
          onChatChange={setCurrentChatId}
        />
      </div>
    </>
  );
}

export default App;
