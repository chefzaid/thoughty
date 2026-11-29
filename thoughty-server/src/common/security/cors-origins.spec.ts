import { DEVELOPMENT_CORS_ORIGINS, getCorsOrigins } from './cors-origins';

describe('getCorsOrigins', () => {
  it('reads the comma-separated origins, trimmed', () => {
    expect(
      getCorsOrigins('https://thoughty.example.com, https://www.thoughty.example.com ,'),
    ).toEqual(['https://thoughty.example.com', 'https://www.thoughty.example.com']);
  });

  it.each([undefined, '', ' , '])('falls back to the development origins for %p', (value) => {
    expect(getCorsOrigins(value)).toEqual(DEVELOPMENT_CORS_ORIGINS);
  });
});
