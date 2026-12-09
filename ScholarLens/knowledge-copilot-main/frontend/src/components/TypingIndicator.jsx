function TypingIndicator() {
  return (
    <div className="flex justify-start w-full animate-fade-in">
      <div className="assistant-bubble border border-white/[0.06] rounded-2xl rounded-bl-md px-4 py-3 shadow-sm">
        <div className="flex items-center gap-2 mb-3 pb-2 border-b border-white/[0.08]">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-teal-500 to-cyan-600 flex items-center justify-center shadow-sm shadow-teal-500/20">
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <span className="text-xs text-gray-400 font-medium tracking-wide">
            ScholarLens
          </span>
        </div>

        <div className="flex items-center gap-1.5 py-1">
          <div className="w-2 h-2 bg-teal-400 rounded-full typing-dot"></div>
          <div className="w-2 h-2 bg-teal-400 rounded-full typing-dot"></div>
          <div className="w-2 h-2 bg-teal-400 rounded-full typing-dot"></div>
          <span className="text-xs text-gray-500 ml-2">Generating response...</span>
        </div>
      </div>
    </div>
  );
}

export default TypingIndicator;

