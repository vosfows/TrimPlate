import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import App from '../App';

describe('Welcome gate', () => {
  beforeEach(() => window.localStorage.clear());

  it('shows welcome screen for a new user', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /trimplate/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /continue on this device/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    const passwordInput = screen.getByLabelText(/^password$/i);
    expect(passwordInput).toHaveAttribute('type', 'password');
    expect(screen.getByRole('button', { name: /show password/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /android/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /ios/i })).toBeInTheDocument();
  });

  it('continue on this device goes to onboarding wizard', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /continue on this device/i }));
    expect(screen.getByLabelText(/your name/i)).toBeInTheDocument();
  });
});
