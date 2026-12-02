import test from 'node:test';
import assert from 'node:assert/strict';
import { checkoutBrowserOrigin } from '../src/lib/checkout-origin.ts';

test('Wire browser returns keep the supported initiating host despite a different canonical webhook host', () => {
  for (const origin of [
    'https://vxnta-movie.netlify.app',
    'https://deploy-preview-12--vxnta-movie.netlify.app',
    'https://vxnta-movie-app.onrender.com',
  ])
    assert.equal(
      checkoutBrowserOrigin(`${origin}/api/checkout`, 'https://vxnta-movie-app.onrender.com', true),
      origin,
    );
  assert.equal(
    checkoutBrowserOrigin(
      'https://watch.example.test/api/checkout',
      'https://watch.example.test/',
      true,
    ),
    'https://watch.example.test',
  );
});
test('browser return origins reject lookalike domains, credentials and insecure production URLs', () => {
  const fallback = 'https://vxnta-movie-app.onrender.com';
  for (const value of [
    'https://vxnta-movie.netlify.app.evil.test/api/checkout',
    'https://deploy-preview-12--other.netlify.app/api/checkout',
    'https://vxnta-movie.netlify.app:444/api/checkout',
    'https://user:pass@vxnta-movie.netlify.app/api/checkout',
    'http://vxnta-movie.netlify.app/api/checkout',
    'javascript:alert(1)',
    'not a URL',
  ])
    assert.equal(checkoutBrowserOrigin(value, undefined, true), fallback);
  assert.equal(
    checkoutBrowserOrigin('http://127.0.0.1:3100/api/checkout', undefined, false),
    'http://127.0.0.1:3100',
  );
});
