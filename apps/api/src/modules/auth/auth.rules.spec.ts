import { passwordSimilarityProblem } from './auth.rules';

describe('passwordSimilarityProblem', () => {
  const email = 'somchai.k@example.com';
  const name = 'Somchai Kaewdee';

  it('accepts a password unrelated to the email and name', () => {
    expect(passwordSimilarityProblem('blue-river-42', email, name)).toBeNull();
  });

  it('rejects the email itself, ignoring case', () => {
    expect(passwordSimilarityProblem('SOMCHAI.K@example.com', email, name)).toMatch(/same as your email/);
  });

  it('rejects a password containing the email local part', () => {
    expect(passwordSimilarityProblem('xxsomchai.k99', email, name)).toMatch(/must not contain/);
  });

  it('rejects a password containing a name word or the full name', () => {
    expect(passwordSimilarityProblem('kaewdee2026', email, name)).toMatch(/must not contain/);
    expect(passwordSimilarityProblem('SomchaiKaewdee!', email, name)).toMatch(/must not contain/);
  });

  it('ignores very short name parts', () => {
    expect(passwordSimilarityProblem('blue-river-42', 'al@x.io', 'Al B')).toBeNull();
  });
});
