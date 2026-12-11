import { hashPassword, verifyPassword, signToken, verifyToken } from './tokens';

describe('password hashing', () => {
  it('verifies a correct password and rejects a wrong one', () => {
    const stored = hashPassword('S3cret!');
    expect(stored).toContain(':');
    expect(verifyPassword('S3cret!', stored)).toBe(true);
    expect(verifyPassword('wrong', stored)).toBe(false);
  });

  it('handles malformed stored hashes safely', () => {
    expect(verifyPassword('x', 'garbage')).toBe(false);
  });
});

describe('jwt tokens', () => {
  const secret = 'test-secret';

  it('signs and verifies a token payload', () => {
    const token = signToken({ sub: 'u1', email: 'a@b.c', role: 'admin' }, secret);
    const payload = verifyToken(token, secret);
    expect(payload.sub).toBe('u1');
    expect(payload.role).toBe('admin');
  });

  it('rejects a token signed with another secret', () => {
    const token = signToken({ sub: 'u1', email: 'a@b.c', role: 'user' }, secret);
    expect(() => verifyToken(token, 'other-secret')).toThrow();
  });
});
