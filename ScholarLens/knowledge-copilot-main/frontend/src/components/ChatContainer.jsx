
import { useState, useRef, useEffect, useCallback } from 'react';
import MessageList from './MessageList';
import ChatInput from './ChatInput';
import ModelSelector from './ModelSelector';
import Sidebar from './Sidebar';
import { streamChat, stopChat, fetchMessages } from '../services/api';

function ChatContainer({
  models,
  selectedModel,
  onModelChange,
  chatId,
  onChatChange
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [think, setThink] = useState(false);

  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [nextCursor, setNextCursor] = useState(null);

  const [initialLoadDone, setInitialLoadDone] = useState(false);
  const [initialLoadError, setInitialLoadError] = useState('');
  const [olderMessagesError, setOlderMessagesError] = useState('');
  const [historyRetry, setHistoryRetry] = useState(0);

  const [canLoadMore, setCanLoadMore] = useState(false);

  // Refs
  const messagesEndRef = useRef(null);
  const scrollContainerRef = useRef(null);

  const abortControllerRef = useRef(null);
  const currentPromptRef = useRef('');
  const currentResponseRef = useRef('');

  const prevScrollHeightRef = useRef(0);
  const prevScrollTopRef = useRef(0);
  const wasLoadingMoreRef = useRef(false);

  // Load initial messages when chat changes or retry is requested.
  useEffect(() => {
    let isActive = true;

    const loadInitialMessages = async () => {
      setMessages([]);
      setInitialLoadDone(false);
      setInitialLoadError('');
      setOlderMessagesError('');

      setCanLoadMore(false);
      setHasMore(true);
      setNextCursor(null);

      setIsLoadingMore(false);

      prevScrollHeightRef.current = 0;
      prevScrollTopRef.current = 0;

      try {
        const data = await fetchMessages(chatId, null, 20);

        if (!isActive) return;

        setMessages(data.messages || []);
        setHasMore(data.has_more);
        setNextCursor(data.next_cursor);

        setInitialLoadDone(true);

        // Allow the initial render to finish before enabling pagination.
        setTimeout(() => {
          if (isActive) {
            setCanLoadMore(true);
          }
        }, 500);

      } catch (error) {
        if (!isActive) return;

        console.error('Failed to load messages:', error);

        setInitialLoadError(
          error.message || 'Unable to load chat history.'
        );

        setInitialLoadDone(true);
        setCanLoadMore(false);
      }
    };

    loadInitialMessages();

    return () => {
      isActive = false;
    };
  }, [chatId, historyRetry]);

  // Load older messages.
  const loadMoreMessages = useCallback(async () => {
    if (
      isLoadingMore ||
      !hasMore ||
      !nextCursor ||
      olderMessagesError
    ) {
      return;
    }

    if (scrollContainerRef.current) {
      prevScrollHeightRef.current =
        scrollContainerRef.current.scrollHeight;

      prevScrollTopRef.current =
        scrollContainerRef.current.scrollTop;
    }

    setIsLoadingMore(true);
    setOlderMessagesError('');

    try {
      const data = await fetchMessages(chatId, nextCursor, 20);

      if (data.messages?.length > 0) {
        setMessages(prev => [...data.messages, ...prev]);
      }

      setHasMore(data.has_more);
      setNextCursor(data.next_cursor);

    } catch (error) {
      console.error('Failed to load older messages:', error);

      setOlderMessagesError(
        error.message || 'Unable to load older messages.'
      );
    } finally {
      setIsLoadingMore(false);
    }
  }, [
    isLoadingMore,
    hasMore,
    nextCursor,
    chatId,
    olderMessagesError
  ]);

  // Retry loading older messages.
  const retryOlderMessages = () => {
    setOlderMessagesError('');
  };

  // Restore scroll position after loading older messages.
  useEffect(() => {
    if (
      scrollContainerRef.current &&
      prevScrollHeightRef.current > 0 &&
      !isLoadingMore
    ) {
      requestAnimationFrame(() => {
        if (scrollContainerRef.current) {
          const newScrollHeight =
            scrollContainerRef.current.scrollHeight;

          const heightDiff =
            newScrollHeight - prevScrollHeightRef.current;

          scrollContainerRef.current.scrollTo({
            top: prevScrollTopRef.current + heightDiff,
            behavior: 'instant'
          });

          prevScrollHeightRef.current = 0;
          prevScrollTopRef.current = 0;
        }
      });
    }
  }, [messages, isLoadingMore]);

  // Infinite scroll handler.
  const handleScroll = useCallback((e) => {
    if (!initialLoadDone || !canLoadMore) return;

    const { scrollTop, scrollHeight, clientHeight } = e.target;

    if (
      scrollTop < 100 &&
      hasMore &&
      !isLoadingMore &&
      !olderMessagesError &&
      scrollHeight > clientHeight
    ) {
      loadMoreMessages();
    }
  }, [
    initialLoadDone,
    canLoadMore,
    hasMore,
    isLoadingMore,
    olderMessagesError,
    loadMoreMessages
  ]);

  // Scroll to bottom.
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({
      behavior: 'smooth'
    });
  };

  useEffect(() => {
    wasLoadingMoreRef.current = isLoadingMore;
  }, [isLoadingMore]);

  // Scroll to bottom after initial history load.
  useEffect(() => {
    if (
      initialLoadDone &&
      messages.length > 0 &&
      !wasLoadingMoreRef.current
    ) {
      const timeoutId = setTimeout(() => {
        if (!wasLoadingMoreRef.current) {
          scrollToBottom();
        }
      }, 100);

      return () => clearTimeout(timeoutId);
    }
  }, [initialLoadDone]);

  // Send message and stream response.
  const handleSendMessage = async (content) => {
    if (
      !content.trim() ||
      isStreaming ||
      !selectedModel
    ) {
      return;
    }

    const trimmedContent = content.trim();

    currentPromptRef.current = trimmedContent;
    currentResponseRef.current = '';

    const userMessageId = Date.now();
    const assistantMessageId = userMessageId + 1;

    const userMessage = {
      id: userMessageId,
      role: 'user',
      content: trimmedContent
    };

    const assistantMessage = {
      id: assistantMessageId,
      role: 'assistant',
      content: ''
    };

    setMessages(prev => [
      ...prev,
      userMessage,
      assistantMessage
    ]);

    setTimeout(() => scrollToBottom(), 50);

    setIsStreaming(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      let fullResponse = '';

      for await (const chunk of streamChat(
        selectedModel,
        trimmedContent,
        chatId,
        think,
        controller.signal
      )) {
        fullResponse += chunk;
        currentResponseRef.current = fullResponse;

        setMessages(prev =>
          prev.map(message =>
            message.id === assistantMessageId
              ? {
                  ...message,
                  content: fullResponse
                }
              : message
          )
        );
      }

    } catch (error) {
      if (error.name === 'AbortError') {
        console.log('Generation stopped by user');
      } else {
        console.error('Streaming error:', error);

        const partialResponse = currentResponseRef.current;

        setMessages(prev =>
          prev.map(message =>
            message.id === assistantMessageId
              ? {
                  ...message,
                  content: partialResponse || (
                    error.message ||
                    'Sorry, an error occurred while generating the response.'
                  ),
                  isError: !partialResponse
                }
              : message
          )
        );
      }
    } finally {
      setIsStreaming(false);

      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  };

  // Stop generation.
  const handleStopGeneration = async () => {
    const controller = abortControllerRef.current;

    if (!controller) return;

    controller.abort();

    const prompt = currentPromptRef.current;
    const partialResponse = currentResponseRef.current;

    if (prompt && partialResponse) {
      await stopChat(
        prompt,
        partialResponse,
        chatId
      );
    }
  };

  // Clear current chat messages.
  const clearChat = () => {
    setMessages([]);
    setOlderMessagesError('');
  };

  // Retry initial chat history.
  const retryInitialMessages = () => {
    setHistoryRetry(prev => prev + 1);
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
              <svg
                className="w-6 h-6 text-gray-300"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            </button>

            {/* Atomic Logo */}
            <div className="relative w-11 h-11 flex-shrink-0 rounded-xl border border-teal-300/20 bg-gradient-to-br from-teal-400/20 to-cyan-500/10 flex items-center justify-center shadow-lg shadow-teal-950/30">
              <svg
                className="w-7 h-7 text-teal-300"
                viewBox="0 0 48 48"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              >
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
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            </button>
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 min-h-0 glass rounded-2xl overflow-hidden flex flex-col">

          {/* Initial History Error */}
          {initialLoadError && (
            <div
              role="alert"
              className="mx-3 mt-3 p-3 rounded-xl border border-red-500/25 bg-red-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-red-300">
                  Could not load chat history
                </p>
                <p className="text-xs text-red-200/80 mt-1 break-words">
                  {initialLoadError}
                </p>
              </div>

              <button
                onClick={retryInitialMessages}
                className="px-3 py-2 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-200 text-sm font-medium transition-colors flex-shrink-0"
              >
                Retry
              </button>
            </div>
          )}

          {/* Older Messages Error */}
          {olderMessagesError && (
            <div
              role="alert"
              className="mx-3 mt-3 p-3 rounded-xl border border-amber-500/25 bg-amber-500/10 flex items-center justify-between gap-3"
            >
              <p className="text-xs text-amber-200 break-words">
                {olderMessagesError}
              </p>

              <button
                onClick={retryOlderMessages}
                className="px-3 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 text-sm font-medium transition-colors flex-shrink-0"
              >
                Retry
              </button>
            </div>
          )}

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
            onThinkToggle={() => setThink(prev => !prev)}
          />
        </div>
      </div>
    </>
  );
}

export default ChatContainer;
