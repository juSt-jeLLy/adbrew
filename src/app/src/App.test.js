import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from './App';

beforeEach(() => {
  global.fetch = jest.fn(() =>
    Promise.resolve({
      ok: true,
      json: () =>
        Promise.resolve({
          data: { todos: [] },
          meta: {
            page: 1,
            page_size: 5,
            total_items: 0,
            total_pages: 1,
            has_next: false,
            has_previous: false,
          },
          error: null,
        }),
    })
  );
});

afterEach(() => {
  jest.resetAllMocks();
});

test('renders todo headings', async () => {
  render(<App />);
  expect(screen.getByText(/list of todos/i)).toBeInTheDocument();
  expect(screen.getByText(/create a todo/i)).toBeInTheDocument();
  await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));
  expect(screen.getByText(/0 items across page 1 of 1/i)).toBeInTheDocument();
});

test('shows client-side validation for blank todo submissions', async () => {
  render(<App />);

  await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));

  fireEvent.click(screen.getByRole('button', { name: /add todo/i }));

  expect(screen.getByText(/please enter a todo description/i)).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledTimes(1);
});
