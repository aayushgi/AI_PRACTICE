
const API_BASE_URL = 'http://localhost:8000';

// Extract a useful error message from a failed API response.
async function getErrorMessage(response, fallbackMessage) {
  try {
    const text = await response.text();

    if (text) {
      try {
        const data = JSON.parse(text);

        if (data.detail) {
          return typeof data.detail === 'string'
            ? data.detail
            : JSON.stringify(data.detail);
        }

        if (data.error) {
          return data.error;
        }

        if (data.message) {
          return data.message;
        }
      } catch {
        return text;
      }
    }
  } catch {
    // Use the fallback message if the response body cannot be read.
  }

  return `${fallbackMessage} (HTTP ${response.status})`;
}

// Centralized API request and JSON response handling.
async function requestJson(url, options = {}, fallbackMessage = 'API request failed') {
  let response;

  try {
    response = await fetch(url, options);
  } catch (error) {
    if (error.name === 'AbortError') {
      throw error;
    }

    throw new Error(
      'Cannot connect to the backend. Please make sure the backend server is running.'
    );
  }

  if (!response.ok) {
    throw new Error(await getErrorMessage(response, fallbackMessage));
  }

  try {
    return await response.json();
  } catch {
    throw new Error('The backend returned an invalid response.');
  }
}

// Models API
export async function fetchModels() {
  const data = await requestJson(
    `${API_BASE_URL}/api/models`,
    {},
    'Failed to fetch models'
  );

  return data.models;
}

// Chat Sessions API
export async function fetchChatSessions() {
  const data = await requestJson(
    `${API_BASE_URL}/api/chat/sessions`,
    {},
    'Failed to fetch chat sessions'
  );

  return data.sessions;
}

export async function createNewChat() {
  return await requestJson(
    `${API_BASE_URL}/api/chat/new`,
    { method: 'POST' },
    'Failed to create a new chat'
  );
}

export async function deleteChat(chatId) {
  return await requestJson(
    `${API_BASE_URL}/api/chat/delete`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId }),
    },
    'Failed to delete chat'
  );
}

export async function renameChat(chatId, newTitle) {
  return await requestJson(
    `${API_BASE_URL}/api/chat/rename`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        new_title: newTitle,
      }),
    },
    'Failed to rename chat'
  );
}

// Messages API
export async function fetchMessages(
  chatId = 'default',
  cursorId = null,
  limit = 20
) {
  const params = new URLSearchParams({
    chat_id: chatId,
    limit: limit.toString(),
  });

  if (cursorId !== null && cursorId !== undefined) {
    params.append('cursor_id', cursorId.toString());
  }

  return await requestJson(
    `${API_BASE_URL}/api/messages?${params}`,
    {},
    'Failed to fetch messages'
  );
}

// Chat streaming API
export async function* streamChat(
  model,
  message,
  chatId = 'default',
  think = false,
  signal = null
) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        message,
        chat_id: chatId,
        think,
      }),
      signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') {
      throw error;
    }

    throw new Error(
      'Cannot connect to the backend. Please check whether the backend server is running.'
    );
  }

  if (!response.ok) {
    throw new Error(
      await getErrorMessage(response, 'Failed to send message')
    );
  }

  if (!response.body) {
    throw new Error('The backend did not provide a response stream.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  let buffer = '';

  // Process one SSE data line.
  function parseEventLine(line) {
    if (!line.startsWith('data:')) {
      return null;
    }

    const rawData = line.slice(5).trim();

    if (!rawData) {
      return null;
    }

    try {
      return JSON.parse(rawData);
    } catch {
      return null;
    }
  }

  try {
    while (true) {
      const { done, value } = await reader.read();

      buffer += decoder.decode(value || new Uint8Array(), {
        stream: !done,
      });

      const lines = buffer.split('\n');

      // Keep incomplete data until the next read.
      buffer = done ? '' : lines.pop() || '';

      // Process all complete lines.
      for (const line of lines) {
        const data = parseEventLine(line.replace(/\r$/, ''));

        if (!data) {
          continue;
        }

        if (data.error) {
          throw new Error(data.error);
        }

        if (typeof data.content === 'string') {
          yield data.content;
        }

        if (data.done) {
          return;
        }
      }

      // Process the final buffered event when the stream ends.
      if (done) {
        if (buffer.trim()) {
          const data = parseEventLine(buffer.replace(/\r$/, ''));

          if (data?.error) {
            throw new Error(data.error);
          }

          if (typeof data?.content === 'string') {
            yield data.content;
          }

          if (data?.done) {
            return;
          }
        }

        break;
      }
    }
  } finally {
    reader.releaseLock();
  }
}

// Stop generation and save partial response.
export async function stopChat(
  prompt,
  partialResponse,
  chatId = 'default'
) {
  try {
    const data = await requestJson(
      `${API_BASE_URL}/api/stop`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt,
          partial_response: partialResponse,
          chat_id: chatId,
        }),
      },
      'Failed to save partial response'
    );

    return data;
  } catch (error) {
    console.error('Failed to save partial history:', error);

    return { success: false };
  }
}

// Backend and Ollama health check.
export async function checkHealth() {
  try {
    return await requestJson(
      `${API_BASE_URL}/api/health`,
      {},
      'Health check failed'
    );
  } catch (error) {
    return {
      status: 'error',
      ollama_connected: false,
      error: error.message,
    };
  }
}
