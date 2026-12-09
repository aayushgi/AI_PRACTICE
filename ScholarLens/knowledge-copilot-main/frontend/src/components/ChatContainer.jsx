
import { useState, useRef, useEffect, useCallback } from 'react';
import MessageList from './MessageList';
import ChatInput from './ChatInput';
import ModelSelector from './ModelSelector';
import Sidebar from './Sidebar';
import { streamChat, stopChat, fetchMessages } from '../services/api';

function ChatContainer({ models, selectedModel, onModelChange, chatId, onChatChange }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [think, setThink] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [nextCursor, setNextCursor] = useState(null);
  const [initialLoadDone, setInitialLoadDone] = useState(false);

  const messagesEndRef = useRef(null);
  const abortControllerRef = useRef(null);
  const currentPromptRef = useRef('');
  const currentResponseRef = useRef('');

  const [canLoadMore, setCanLoadMore] = useState(false);

  // Load initial messages on mount or when chatId changes
  useEffect(() => {
    const loadInitialMessages = async () => {
      setMessages([]);
      setInitialLoadDone(false);
      setCanLoadMore(false);
      setHasMore(true);
      setNextCursor(null);

      try {
        const data = await fetchMessages(chatId, null, 20);
        setMessages(data.messages);
        setHasMore(data.has_more);
        setNextCursor(data.next_cursor);
        setInitialLoadDone(true);

        setTimeout(() => {
          setCanLoadMore(true);
        }, 500);
      } catch (error) {
        console.error('Failed to load messages:', error);
        setInitialLoadDone(true);
        setCanLoadMore(true);
      }
    };

    loadInitialMessages();
  }, [chatId]);

  // Scroll container refs
  const scrollContainerRef = useRef(null);
  const prevScrollHeightRef = useRef(0);
  const prevScrollTopRef = useRef(0);

  // Load older messages
  const loadMoreMessages = useCallback(async () => {
    if (isLoadingMore || !hasMore || !nextCursor) return;

    if (scrollContainerRef.current) {
      prevScrollHeightRef.current = scrollContainerRef.current.scrollHeight;
      prevScrollTopRef.current = scrollContainerRef.current.scrollTop;
    }

    setIsLoadingMore(true);

    try {
      const data = await fetchMessages(chatId, nextCursor, 20);

      if (data.messages.length > 0) {
        setMessages(prev => [...data.messages, ...prev]);
        setHasMore(data.has_more);
        setNextCursor(data.next_cursor);
      }
    } catch (error) {
      console.error('Failed to load more messages:', error);
    } finally {
      setIsLoadingMore(false);
    }
  }, [isLoadingMore, hasMore, nextCursor, chatId]);

  // Restore scroll position after loading older messages
  useEffect(() => {
    if (scrollContainerRef.current && prevScrollHeightRef.current > 0) {
      requestAnimationFrame(() => {
        if (scrollContainerRef.current) {
          const newScrollHeight = scrollContainerRef.current.scrollHeight;
          const heightDiff = newScrollHeight - prevScrollHeightRef.current;

          scrollContainerRef.current.scrollTo({
            top: prevScrollTopRef.current + heightDiff,
            behavior: 'instant'
          });

          prevScrollHeightRef.current = 0;
          prevScrollTopRef.current = 0;
        }
      });
    }
  }, [messages]);

  // Infinite scroll handler
  const handleScroll = useCallback((e) => {
    if (!initialLoadDone || !canLoadMore) return;

    const { scrollTop, scrollHeight, clientHeight } = e.target;

    if (
      scrollTop < 100 &&
      hasMore &&
      !isLoadingMore &&
      scrollHeight > clientHeight
    ) {
      loadMoreMessages();
    }
  }, [hasMore, isLoadingMore, loadMoreMessages, initialLoadDone, canLoadMore]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const wasLoadingMoreRef = useRef(false);

  useEffect(() => {
    wasLoadingMoreRef.current = isLoadingMore;
  }, [isLoadingMore]);

  // Scroll to bottom after initial load
  useEffect(() => {
    if (initialLoadDone && messages.length > 0 && !wasLoadingMoreRef.current) {
      const timeoutId = setTimeout(() => {
        if (!wasLoadingMoreRef.current) {
          scrollToBottom();
        }
      }, 100);

      return () => clearTimeout(timeoutId);
    }
  }, [initialLoadDone]);

  // Send message and stream response
  const handleSendMessage = async (content) => {
    if (!content.trim() || isStreaming) return;

    const trimmedContent = content.trim();

    currentPromptRef.current = trimmedContent;
    currentResponseRef.current = '';

    const userMessage = {
      id: Date.now(),
      role: 'user',
      content: trimmedContent,
    };

    setMessages(prev => [...prev, userMessage]);

    setTimeout(() => scrollToBottom(), 50);

    const assistantMessage = {
      id: Date.now() + 1,
      role: 'assistant',
      content: '',
    };

    setMessages(prev => [...prev, assistantMessage]);
    setIsStreaming(true);

    abortControllerRef.current = new AbortController();

    try {
      let fullResponse = '';

      for await (const chunk of streamChat(
        selectedModel,
        trimmedContent,
        chatId,
        think,
        abortControllerRef.current.signal
      )) {
        fullResponse += chunk;
        currentResponseRef.current = fullResponse;

        setMessages(prev => {
          const updated = [...prev];

          updated[updated.length - 1] = {
            ...updated[updated.length - 1],
            content: fullResponse,
          };

          return updated;
        });
      }
    } catch (error) {
      if (error.name === 'AbortError') {
        console.log('Generation stopped by user');
      } else {
        console.error('Streaming error:', error);

        setMessages(prev => {
          const updated = [...prev];

          updated[updated.length - 1] = {
            ...updated[updated.length - 1],
            content:
              currentResponseRef.current ||
              'Sorry, an error occurred while generating the response.',
            isError: !currentResponseRef.current,
          };

          return updated;
        });
      }
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  };

  // Stop generation
  const handleStopGeneration = async () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();

      if (currentPromptRef.current && currentResponseRef.current) {
        await stopChat(
          currentPromptRef.current,
          currentResponseRef.current,
          chatId
        );
      }
    }
  };

  // Clear current chat messages
  const clearChat = () => {
    setMessages([]);
  };

  return (
    <>
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        currentChatId={chatId}
        onChatSelect={onChatChange}
        onNewChat={onChatChange}
      />

      <div className="flex flex-col h-full min-h-0 w-full max-w-4xl mx-auto p-3 sm:p-4">

        {/* Header */}
        <header className="glass rounded-2xl p-3 sm:p-4 mb-3 sm:mb-4 flex flex-wrap items-center justify-between gap-3 animate-fade-in">

          <div className="flex items-center gap-3 min-w-0">
            {/* Hamburger Menu */}
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors flex-shrink-0"
              title="Open chats"
              aria-label="Open chats"
            >
              <svg className="w-6 h-6 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            {/* Atomic Logo */}
            <div className="relative w-11 h-11 flex-shrink-0 rounded-xl border border-teal-300/20 bg-gradient-to-br from-teal-400/20 to-cyan-500/10 flex items-center justify-center shadow-lg shadow-teal-950/30">
              <svg className="w-7 h-7 text-teal-300" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.6">
                <ellipse cx="24" cy="24" rx="19" ry="8" transform="rotate(45 24 24)" />
                <ellipse cx="24" cy="24" rx="19" ry="8" transform="rotate(-45 24 24)" />
                <ellipse cx="24" cy="24" rx="19" ry="8" />
                <circle cx="24" cy="24" r="3.5" fill="currentColor" stroke="none" />
                <circle cx="38" cy="15" r="2" fill="currentColor" stroke="none" />
              </svg>
            </div>

            <div className="min-w-0">
              <h1 className="text-xl font-bold gradient-text tracking-tight">
                ScholarLens
              </h1>
              <p className="text-xs text-gray-400 tracking-wide truncate">
                AI Research Assistant
              </p>
            </div>
          </div>

          {/* Header Controls */}
          <div className="flex items-center justify-end gap-2 sm:gap-3 w-full sm:w-auto min-w-0">
            <ModelSelector
              models={models}
              selectedModel={selectedModel}
              onChange={onModelChange}
              disabled={isStreaming}
            />

            <button
              onClick={clearChat}
              disabled={isStreaming || messages.length === 0}
              className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
              title="Clear chat"
              aria-label="Clear chat"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 min-h-0 glass rounded-2xl overflow-hidden flex flex-col">
          <MessageList
            messages={messages}
            isStreaming={isStreaming}
            messagesEndRef={messagesEndRef}
            onScroll={handleScroll}
            isLoadingMore={isLoadingMore}
            scrollContainerRef={scrollContainerRef}
            initialLoadDone={initialLoadDone}
            onSend={handleSendMessage}
          />

          {/* Input */}
          <ChatInput
            onSend={handleSendMessage}
            disabled={isStreaming}
            isStreaming={isStreaming}
            onStop={handleStopGeneration}
            think={think}
            onThinkToggle={() => setThink(!think)}
          />
        </div>
      </div>
    </>
  );
}

export default ChatContainer;
