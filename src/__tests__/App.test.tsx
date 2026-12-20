import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import App from '../App';

describe('TrimPlate App end-to-end user flows', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('guides a new user through profile setup, generates an allergy-safe meal plan, and computes daily calories as food is logged', () => {
    render(<App />);

    // Welcome screen
    fireEvent.click(screen.getByRole('button', { name: /continue on this device/i }));

    // Step 1: Basics
    expect(screen.getByText(/Welcome to TrimPlate/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Your name/i), {
      target: { value: 'Kevin' },
    });
    fireEvent.change(screen.getByLabelText(/Age/i), {
      target: { value: '28' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));

    // Step 2: Body & Target Weight
    fireEvent.change(screen.getByLabelText(/Height/i), {
      target: { value: '175' },
    });
    fireEvent.change(screen.getByLabelText(/Current weight/i), {
      target: { value: '82' },
    });
    fireEvent.change(screen.getByLabelText(/Target weight/i), {
      target: { value: '72' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));

    // Step 3: Work & Exercise
    fireEvent.click(screen.getByRole('button', { name: /Desk \/ Office/i }));
    fireEvent.click(screen.getByRole('button', { name: /3–4 days\/wk/i }));
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));

    // Step 4: Allergies & Diet
    fireEvent.click(screen.getByRole('button', { name: /Peanuts/i }));
    fireEvent.click(screen.getByRole('button', { name: /Dairy/i }));
    fireEvent.click(screen.getByRole('button', { name: /Create My Plan/i }));

    // Today screen shows target calories and 0 eaten initially
    expect(screen.getByText(/Hi, Kevin/i)).toBeInTheDocument();
    expect(screen.getByTestId('calories-consumed')).toHaveTextContent('0');

    // Open Meal Plan tab and verify allergy-safe meals
    fireEvent.click(screen.getByRole('button', { name: /Meal Plan/i }));
    expect(screen.getByText(/Today's Meal Plan/i)).toBeInTheDocument();
    expect(screen.getByText(/Avoiding:/i)).toBeInTheDocument();

    // Log the planned breakfast directly
    const breakfastCard = screen.getByTestId('planned-meal-breakfast');
    const breakfastKcalText = within(breakfastCard).getByTestId(
      'planned-meal-calories'
    ).textContent;
    const breakfastKcal = Number(breakfastKcalText?.replace(/\D/g, '') ?? '0');
    expect(breakfastKcal).toBeGreaterThan(0);

    fireEvent.click(
      within(breakfastCard).getByRole('button', { name: /I Ate This/i })
    );

    // Go to Log Food tab and log a Banana (105 kcal) + a Custom Food (250 kcal)
    fireEvent.click(screen.getByRole('button', { name: /Log Food/i }));
    fireEvent.change(screen.getByPlaceholderText(/Search foods/i), {
      target: { value: 'Banana' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Banana\b/i }));
    fireEvent.click(screen.getByRole('button', { name: /Add to Today/i }));

    // Switch to Custom / Scan form
    fireEvent.click(screen.getByRole('button', { name: /Custom\s*\/\s*Scan/i }));
    fireEvent.change(screen.getByLabelText(/Food or meal name/i), {
      target: { value: 'Home Soup' },
    });
    fireEvent.change(screen.getByLabelText(/Calories \(kcal\)/i), {
      target: { value: '250' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save & Log Food/i }));

    // Return to Today tab and verify automatic daily calorie total
    fireEvent.click(screen.getByRole('button', { name: /Today/i }));
    const expectedTotal = breakfastKcal + 105 + 250;
    expect(screen.getByTestId('calories-consumed')).toHaveTextContent(
      String(expectedTotal)
    );

    // Delete Banana entry and verify daily calorie total immediately drops by 105
    fireEvent.click(screen.getByRole('button', { name: /Delete Banana/i }));
    expect(screen.getByTestId('calories-consumed')).toHaveTextContent(
      String(expectedTotal - 105)
    );

    // Undo delete restores Banana (+105 kcal)
    fireEvent.click(screen.getByRole('button', { name: /^Undo$/i }));
    expect(screen.getByTestId('calories-consumed')).toHaveTextContent(
      String(expectedTotal)
    );

    // Edit Banana servings from 1 to 2 -> total increases by another 105 kcal
    fireEvent.click(screen.getByRole('button', { name: /Edit Banana/i }));
    fireEvent.change(screen.getByLabelText(/Edit servings for Banana/i), {
      target: { value: '2' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Save$/i }));
    expect(screen.getByTestId('calories-consumed')).toHaveTextContent(
      String(expectedTotal + 105)
    );

    // Edit profile to change target weight from 72 to 82 (maintenance) -> daily calories rise
    fireEvent.click(screen.getByRole('button', { name: /Profile/i }));
    fireEvent.change(screen.getByLabelText(/Target \(kg\)/i), {
      target: { value: '82' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /Save Profile & Refresh Plan/i })
    );
    expect(screen.getByText(/Updated! New target:/i)).toBeInTheDocument();
  });
});
