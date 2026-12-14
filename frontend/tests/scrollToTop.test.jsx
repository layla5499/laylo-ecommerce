import { describe, expect, it } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { ScrollToTop } from '../src/layouts/MainLayout';
import ErrorBoundary from '../src/components/ErrorBoundary';

function Go() {
  const navigate = useNavigate();
  return <button onClick={() => navigate('/b')}>go</button>;
}

describe('ScrollToTop', () => {
  it('survives route changes when scrollTo returns a Promise (regression)', async () => {
    render(
      <MemoryRouter initialEntries={['/a']}>
        <ErrorBoundary>
          <ScrollToTop />
          <Routes>
            <Route path="/a" element={<Go />} />
            <Route path="/b" element={<p>page b</p>} />
          </Routes>
        </ErrorBoundary>
      </MemoryRouter>,
    );
    await act(async () => screen.getByText('go').click());
    expect(screen.getByText('page b')).toBeInTheDocument();
    expect(screen.queryByText('Something went wrong')).toBeNull();
  });
});
