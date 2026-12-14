import '@testing-library/jest-dom/vitest';

// Mimic current Chrome, where scroll methods return a Promise. An effect like
// `useEffect(() => window.scrollTo(...))` then hands React a non-function "cleanup" and crashes the app.
window.scrollTo = () => Promise.resolve();
Element.prototype.scrollIntoView = function scrollIntoView() { return Promise.resolve(); };
