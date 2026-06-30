import './App.css';
import { useEffect, useState } from 'react';

const API_BASE_URL = 'http://localhost:8000/todos/';
const DEFAULT_PAGE_SIZE = 5;

function buildTodosUrl(page) {
  const url = new URL(API_BASE_URL);
  url.searchParams.set('page', page);
  url.searchParams.set('page_size', DEFAULT_PAGE_SIZE);
  return url.toString();
}

function getErrorMessage(payload, fallbackMessage) {
  if (payload && payload.error && payload.error.message) {
    return payload.error.message;
  }

  return fallbackMessage;
}

export function App() {
  const [description, setDescription] = useState('');
  const [todos, setTodos] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: DEFAULT_PAGE_SIZE,
    totalItems: 0,
    totalPages: 1,
    hasNext: false,
    hasPrevious: false,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [listError, setListError] = useState('');
  const [submitError, setSubmitError] = useState('');

  async function fetchTodos(page, options = {}) {
    const shouldShowInitialLoader = options.initialLoad === true;

    setListError('');
    if (shouldShowInitialLoader) {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }

    try {
      const response = await fetch(buildTodosUrl(page));
      const data = await response.json();

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Failed to load todos.'));
      }

      const nextTodos = data && data.data && Array.isArray(data.data.todos) ? data.data.todos : [];
      const meta = data && data.meta ? data.meta : {};

      setTodos(nextTodos);
      setPagination({
        page: meta.page || page,
        pageSize: meta.page_size || DEFAULT_PAGE_SIZE,
        totalItems: meta.total_items || 0,
        totalPages: meta.total_pages || 1,
        hasNext: Boolean(meta.has_next),
        hasPrevious: Boolean(meta.has_previous),
      });
    } catch (fetchError) {
      setListError(fetchError.message || 'Failed to load todos.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }

  useEffect(() => {
    fetchTodos(1, { initialLoad: true });
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();

    const trimmedDescription = description.trim();
    if (!trimmedDescription) {
      setSubmitError('Please enter a todo description.');
      return;
    }

    if (trimmedDescription.length > 200) {
      setSubmitError('Todo description must be 200 characters or fewer.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');

    try {
      const response = await fetch(API_BASE_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ description: trimmedDescription }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Failed to create todo.'));
      }

      setDescription('');
      await fetchTodos(1);
    } catch (submitError) {
      setSubmitError(submitError.message || 'Failed to create todo.');
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleDescriptionChange(event) {
    setDescription(event.target.value);
    if (submitError) {
      setSubmitError('');
    }
  }

  function handlePageChange(nextPage) {
    if (nextPage === pagination.page || nextPage < 1 || nextPage > pagination.totalPages) {
      return;
    }

    fetchTodos(nextPage);
  }

  return (
    <main className="App">
      <section className="panel">
        <div className="panel-header">
          <p className="eyebrow">Mongo-backed task board</p>
          <h1>List of TODOs</h1>
          <p className="panel-copy">
            Create items from the form and this list will refresh from the Django API.
          </p>
        </div>

        <div className="list-toolbar">
          <p className="toolbar-copy">
            {pagination.totalItems} item{pagination.totalItems === 1 ? '' : 's'} across page{' '}
            {pagination.page} of {pagination.totalPages}
          </p>
          {isRefreshing ? <span className="refresh-badge">Refreshing...</span> : null}
        </div>

        {listError ? <p className="status-message error-message">{listError}</p> : null}
        {isLoading ? <p className="status-message">Loading todos...</p> : null}

        {!isLoading && !listError && todos.length === 0 ? (
          <p className="status-message">No todos yet. Add the first one below.</p>
        ) : null}

        {!isLoading && todos.length > 0 ? (
          <>
            <ul className="todo-list">
              {todos.map((todo) => (
                <li className="todo-item" key={todo.id}>
                  <p className="todo-description">{todo.description}</p>
                  <p className="todo-meta">Created {new Date(todo.created_at).toLocaleString()}</p>
                </li>
              ))}
            </ul>

            <div className="pagination">
              <button
                className="pagination-button"
                type="button"
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={!pagination.hasPrevious || isRefreshing}
              >
                Previous
              </button>
              <button
                className="pagination-button"
                type="button"
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={!pagination.hasNext || isRefreshing}
              >
                Next
              </button>
            </div>
          </>
        ) : null}
      </section>

      <section className="panel accent-panel">
        <div className="panel-header">
          <p className="eyebrow">New task</p>
          <h2>Create a TODO</h2>
        </div>

        <form className="todo-form" onSubmit={handleSubmit}>
          <label className="field-label" htmlFor="todo">
            TODO description
          </label>
          <input
            id="todo"
            className="todo-input"
            type="text"
            value={description}
            onChange={handleDescriptionChange}
            placeholder="Example: Learn Docker"
            maxLength="200"
            disabled={isSubmitting}
          />
          <div className="form-footer">
            <p className="character-count">{description.trim().length}/200</p>
            {submitError ? <p className="inline-error">{submitError}</p> : null}
          </div>
          <button className="submit-button" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Adding...' : 'Add TODO'}
          </button>
        </form>
      </section>
    </main>
  );
}

export default App;
