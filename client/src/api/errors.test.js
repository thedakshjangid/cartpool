import { ApiError, fieldErrors, FIELD_MESSAGES, toApiError } from './errors';

// Shape copied from the real API (server/src/app.js error handler, Zod issues).
const zod400 = (details) => ({
  response: { status: 400, data: { error: { code: 'VALIDATION_ERROR', message: 'validation error', details } } },
});

describe('fieldErrors', () => {
  it('replaces raw Zod wording with plain messages for known fields', () => {
    const err = toApiError(zod400([
      { path: ['password'], message: 'Too small: expected string to have >=8 characters' },
      { path: ['hostelCode'], message: 'Invalid option: expected one of "A"|"B"' },
      { path: ['email'], message: 'Invalid email address' },
    ]));
    expect(fieldErrors(err)).toEqual({
      password: 'Use 8 to 72 characters.',
      hostelCode: 'Use demo hostel code A or B.',
      email: FIELD_MESSAGES.email,
    });
  });

  it('covers every create-cart field', () => {
    const err = toApiError(zod400([
      { path: ['title'], message: 'Too small: expected string to have >=3 characters' },
      { path: ['pickup'], message: 'Too big: expected string to have <=60 characters' },
      { path: ['durationMinutes'], message: 'Too big: expected number to be <=60' },
    ]));
    const fields = fieldErrors(err);
    expect(fields.title).toBe('Use 3 to 60 characters.');
    expect(fields.pickup).toMatch(/up to 60 characters/);
    expect(fields.durationMinutes).toBe('Choose between 5 and 60 minutes.');
    expect(Object.values(fields).join(' ')).not.toMatch(/Too (small|big)|expected/);
  });

  it('keeps the server message for unknown fields and ignores issues without a field', () => {
    const err = toApiError(zod400([
      { path: ['nickname'], message: 'Something specific' },
      { path: [], message: 'Unrecognized key: "extra"' },
    ]));
    expect(fieldErrors(err)).toEqual({ nickname: 'Something specific' });
  });

  it('returns nothing for non-validation errors', () => {
    expect(fieldErrors(new ApiError({ code: 'NETWORK_ERROR' }))).toEqual({});
    expect(fieldErrors(null)).toEqual({});
  });
});
