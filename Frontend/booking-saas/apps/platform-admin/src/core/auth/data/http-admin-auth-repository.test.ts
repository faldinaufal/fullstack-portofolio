// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 Farhan Aldi Naufal

import { createApiClient } from '@tempora/api-client';
import { describe, expect, it, vi } from 'vitest';
import { createHttpAdminAuthRepository } from './http-admin-auth-repository';

/** A fetch that answers the CSRF request, then an empty 204 like the API does. */
function noContentApi() {
  return vi.fn((url: string) =>
    Promise.resolve(
      url.endsWith('/auth/csrf')
        ? Response.json({ csrfToken: 'token' })
        : new Response(null, { status: 204 }),
    ),
  );
}

describe('createHttpAdminAuthRepository', () => {
  it('accepts the empty 204 of verifying a login code and of logging out', async () => {
    const client = createApiClient({
      baseUrl: 'https://api.test',
      csrfPath: '/v1/admin/auth/csrf',
      fetch: noContentApi() as unknown as typeof fetch,
    });
    const auth = createHttpAdminAuthRepository(client);
    await expect(auth.verify('challenge', '421700')).resolves.toBeUndefined();
    await expect(auth.logout()).resolves.toBeUndefined();
  });
});
