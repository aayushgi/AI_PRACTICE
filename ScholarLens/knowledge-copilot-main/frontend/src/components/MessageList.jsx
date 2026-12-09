import MessageBubble from './MessageBubble';
import TypingIndicator from './TypingIndicator';

function MessageList({
  messages,
  isStreaming,
  messagesEndRef,
  onScroll,
  isLoadingMore,
  scrollContainerRef,
  initialLoadDone,
  onSend
}) {
  const suggestions = [
    {
      icon: '✦',
      title: 'Summarize a research paper',
      description: 'Extract key findings and important insights.',
      prompt: 'Summarize a research paper and explain its key findings.'
    },
    {
      icon: '⌘',
      title: 'Explain a complex concept',
      description: 'Understand difficult topics in simple language.',
      prompt: 'Explain a complex technical concept in simple language.'
    },
    {
      icon: '⇄',
      title: 'Compare research ideas',
      description: 'Explore similarities, differences and trade-offs.',
      prompt: 'Help me compare two research ideas, including their advantages and limitations.'
    },
    {
      icon: '◎',
      title: 'Explore a new topic',
      description: 'Discover useful concepts and directions to study.',
      prompt: 'Help me explore a new research topic and suggest important areas to study.'
    }
  ];

  if (!initialLoadDone) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex items-center gap-2 text-teal-300/70 text-sm">
          <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
          Preparing your workspace...
        </div>
      </div>
    );
  }

  if (messages.length === 0 && !isLoadingMore) {
    return (
      <div className="flex-1 overflow-y-auto flex flex-col items-center justify-center px-5 py-10">
        <div className="w-full max-w-3xl mx-auto text-center animate-fade-in">
          <div className="relative mx-auto mb-7 w-20 h-20">
            <div className="absolute inset-0 rounded-3xl bg-teal-400/10 blur-xl" />
            <div className="relative w-full h-full rounded-3xl border border-teal-300/20 bg-gradient-to-br from-teal-400/15 to-cyan-400/5 flex items-center justify-center shadow-lg shadow-teal-950/30">
              <svg
                className="w-11 h-11 text-teal-300"
                viewBox="0 0 48 48"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <ellipse cx="24" cy="24" rx="19" ry="8" transform="rotate(45 24 24)" />
                <ellipse cx="24" cy="24" rx="19" ry="8" transform="rotate(-45 24 24)" />
                <ellipse cx="24" cy="24" rx="19" ry="8" />
                <circle cx="24" cy="24" r="3.5" fill="currentColor" stroke="none" />
                <circle cx="38" cy="15" r="2" fill="currentColor" stroke="none" />
              </svg>
            </div>
          </div>

          <p className="text-xs font-semibold tracking-[0.28em] uppercase text-teal-300/80 mb-4">
            Your AI Research Workspace
          </p>

          <h2 className="text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight text-white mb-4">
            Think deeper.
            <span className="block mt-1 bg-gradient-to-r from-teal-300 via-cyan-300 to-emerald-200 bg-clip-text text-transparent">
              Discover more.
            </span>
          </h2>

          <p className="text-sm sm:text-base text-gray-400 max-w-lg mx-auto leading-relaxed mb-10">
            Explore ideas, understand research papers, and turn complex
            information into meaningful insights with ScholarLens.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
            {suggestions.map((item) => (
              <button
                key={item.title}
                type="button"
                onClick={() => onSend?.(item.prompt)}
                className="group rounded-2xl border border-white/[0.07] bg-white/[0.025] hover:bg-teal-400/[0.07] hover:border-teal-300/30 p-4 text-left transition-all duration-300 hover:-translate-y-0.5"
              >
                <div className="flex items-center gap-3 mb-2">
                  <span className="w-9 h-9 rounded-xl flex items-center justify-center bg-teal-400/10 text-teal-300 text-lg group-hover:bg-teal-400/20 transition-colors">
                    {item.icon}
                  </span>
                  <span className="text-sm font-medium text-gray-200 group-hover:text-teal-200 transition-colors">
                    {item.title}
                  </span>
                  <svg
                    className="w-4 h-4 ml-auto text-gray-600 group-hover:text-teal-300 group-hover:translate-x-1 transition-all"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M5 12h14m-6-6 6 6-6 6" />
                  </svg>
                </div>
                <p className="text-xs text-gray-500 leading-relaxed pl-12">
                  {item.description}
                </p>
              </button>
            ))}
          </div>

          <p className="text-xs text-gray-600 mt-7">
            Select a suggestion or type your own question below.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth"
      onScroll={onScroll}
      ref={scrollContainerRef}
      style={{ scrollBehavior: 'smooth' }}
    >
      {isLoadingMore && (
        <div className="flex items-center justify-center gap-2 py-4 animate-fade-in">
          <div className="flex gap-1">
            <div className="w-2 h-2 bg-teal-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
            <div className="w-2 h-2 bg-teal-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
            <div className="w-2 h-2 bg-teal-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
          </div>
          <span className="text-gray-400 text-sm ml-2">Loading older messages...</span>
        </div>
      )}

      {messages.map((message, index) => {
        const isLastMessage = index === messages.length - 1;
        const isAssistantStreaming = isStreaming && isLastMessage && message.role === 'assistant';

        if (isAssistantStreaming && message.content === '') {
          return null;
        }

        return (
          <MessageBubble
            key={message.id}
            message={message}
            isLast={isLastMessage}
            isStreaming={isAssistantStreaming}
          />
        );
      })}

      {isStreaming && messages.length > 0 && messages[messages.length - 1].content === '' && (
        <TypingIndicator />
      )}

      <div ref={messagesEndRef} />
    </div>
  );
}

export default MessageList;
