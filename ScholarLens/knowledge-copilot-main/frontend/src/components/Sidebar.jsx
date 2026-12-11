
import { useState, useEffect, useRef } from 'react';
import {
  fetchChatSessions,
  createNewChat,
  deleteChat,
  renameChat,
} from '../services/api';

function Sidebar({ isOpen, onClose, currentChatId, onChatSelect, onNewChat }) {
  const [sessions, setSessions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [isRenaming, setIsRenaming] = useState(false);

  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');

  const [menuOpen, setMenuOpen] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');

  const menuRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      loadSessions();
    }
  }, [isOpen]);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const loadSessions = async () => {
    setIsLoading(true);
    setLoadError('');

    try {
      const data = await fetchChatSessions();
      setSessions(Array.isArray(data) ? data : []);
      return true;
    } catch (error) {
      console.error('Failed to load sessions:', error);
      setLoadError(error.message || 'Could not load your chats. Please try again.');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewChat = async () => {
    if (isCreating) return;

    setIsCreating(true);
    setActionError('');

    try {
      const result = await createNewChat();

      if (!result?.chat_id) {
        throw new Error('The server did not return a valid chat ID.');
      }

      await loadSessions();
      onNewChat(result.chat_id);
      onClose();
    } catch (error) {
      console.error('Failed to create new chat:', error);
      setActionError(error.message || 'Could not create a new chat. Please try again.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteChat = async (chatId) => {
    setMenuOpen(null);

    if (deletingId) return;

    if (confirm('Delete this chat?')) {
      setDeletingId(chatId);
      setActionError('');

      try {
        await deleteChat(chatId);
        await loadSessions();

        if (chatId === currentChatId) {
          onNewChat('default');
        }
      } catch (error) {
        console.error('Failed to delete chat:', error);
        setActionError(error.message || 'Could not delete this chat. Please try again.');
      } finally {
        setDeletingId(null);
      }
    }
  };

  const handleRenameStart = (chatId, currentTitle) => {
    setMenuOpen(null);
    setActionError('');
    setEditingId(chatId);
    setEditTitle(currentTitle || '');
  };

  const handleRenameSubmit = async (chatId) => {
    if (isRenaming || editingId !== chatId) return;

    const trimmedTitle = editTitle.trim();

    if (!trimmedTitle) {
      setActionError('Chat title cannot be empty.');
      setEditingId(null);
      setEditTitle('');
      return;
    }

    setIsRenaming(true);
    setActionError('');

    try {
      await renameChat(chatId, trimmedTitle);
      await loadSessions();
    } catch (error) {
      console.error('Failed to rename chat:', error);
      setActionError(error.message || 'Could not rename this chat. Please try again.');
    } finally {
      setIsRenaming(false);
      setEditingId(null);
      setEditTitle('');
    }
  };

  const handleChatSelect = (chatId) => {
    if (editingId || deletingId) return;

    onChatSelect(chatId);
    onClose();
  };

  const handleRenameCancel = () => {
    setEditingId(null);
    setEditTitle('');
  };

  return (
    <>
      {/* Overlay */}
      <div
        className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      {/* Sidebar */}
      <div
        className={`fixed left-0 top-0 h-full w-72 max-w-[calc(100vw-1rem)] glass z-50 transform transition-transform duration-300 ease-out border-r border-white/10 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="p-4 border-b border-white/10 flex items-center justify-between">
            <h2 className="text-lg font-semibold gradient-text">Chats</h2>

            <button
              onClick={onClose}
              aria-label="Close sidebar"
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
            >
              <svg
                className="w-5 h-5 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          {/* New Chat Button */}
          <div className="p-3">
            <button
              onClick={handleNewChat}
              disabled={isCreating}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-500 hover:to-cyan-500 rounded-xl text-white font-medium transition-all shadow-lg shadow-teal-500/20 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isCreating ? (
                <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4v16m8-8H4"
                  />
                </svg>
              )}
              {isCreating ? 'Creating...' : 'New Chat'}
            </button>
          </div>

          {/* Action Error */}
          {actionError && (
            <div
              role="alert"
              className="mx-3 mb-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-300 text-xs flex items-start gap-2"
            >
              <svg
                className="w-4 h-4 flex-shrink-0 mt-0.5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <span className="flex-1">{actionError}</span>
              <button
                onClick={() => setActionError('')}
                aria-label="Dismiss error"
                className="text-red-300/70 hover:text-red-200"
              >
                ×
              </button>
            </div>
          )}

          {/* Chat List */}
          <div className="flex-1 overflow-y-auto p-3 space-y-1">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="w-6 h-6 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : loadError ? (
              <div className="text-center py-8 px-2">
                <p className="text-sm text-red-300 mb-3">{loadError}</p>
                <button
                  onClick={loadSessions}
                  className="px-4 py-2 rounded-lg bg-teal-600/20 border border-teal-500/30 text-teal-300 hover:bg-teal-600/30 text-sm transition-colors"
                >
                  Try Again
                </button>
              </div>
            ) : sessions.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No chats yet
              </div>
            ) : (
              sessions.map((session) => (
                <div
                  key={session.chat_id}
                  onClick={() => handleChatSelect(session.chat_id)}
                  className={`group relative flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all ${
                    currentChatId === session.chat_id
                      ? 'bg-gradient-to-r from-teal-600/20 to-cyan-600/20 border border-teal-500/30'
                      : 'hover:bg-white/5'
                  }`}
                >
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-500/30 to-cyan-600/30 flex items-center justify-center flex-shrink-0">
                    <svg
                      className="w-4 h-4 text-teal-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                      />
                    </svg>
                  </div>

                  {editingId === session.chat_id ? (
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      onBlur={() => handleRenameSubmit(session.chat_id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          e.currentTarget.blur();
                        }

                        if (e.key === 'Escape') {
                          e.stopPropagation();
                          handleRenameCancel();
                        }
                      }}
                      autoFocus
                      disabled={isRenaming}
                      className="flex-1 min-w-0 bg-white/10 border border-teal-500/50 rounded-lg px-2 py-1 text-sm text-white outline-none focus:border-teal-500 disabled:opacity-60"
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    <span className="flex-1 min-w-0 text-sm text-gray-300 truncate">
                      {session.title || 'New Chat'}
                    </span>
                  )}

                  {/* 3-dot menu button */}
                  {session.chat_id !== 'default' && !editingId && (
                    <div
                      className="relative flex-shrink-0"
                      ref={menuOpen === session.chat_id ? menuRef : null}
                    >
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuOpen(
                            menuOpen === session.chat_id ? null : session.chat_id
                          );
                        }}
                        aria-label="Chat options"
                        className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 p-1.5 hover:bg-white/10 rounded-lg transition-all"
                      >
                        <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 24 24">
                          <circle cx="12" cy="5" r="2" />
                          <circle cx="12" cy="12" r="2" />
                          <circle cx="12" cy="19" r="2" />
                        </svg>
                      </button>

                      {/* Dropdown Menu */}
                      {menuOpen === session.chat_id && (
                        <div className="absolute right-0 top-8 w-32 bg-gray-800 border border-white/10 rounded-xl shadow-xl overflow-hidden z-50 animate-fade-in">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRenameStart(session.chat_id, session.title);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:bg-white/10 transition-colors"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                              />
                            </svg>
                            Rename
                          </button>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteChat(session.chat_id);
                            }}
                            disabled={deletingId === session.chat_id}
                            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50"
                          >
                            {deletingId === session.chat_id ? (
                              <div className="w-4 h-4 border-2 border-red-400/40 border-t-red-400 rounded-full animate-spin" />
                            ) : (
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                />
                              </svg>
                            )}
                            {deletingId === session.chat_id ? 'Deleting...' : 'Delete'}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default Sidebar;
