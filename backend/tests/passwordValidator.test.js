const { validatePassword } = require('../utils/passwordValidator');

describe('Password Validator', () => {
    it('should reject passwords shorter than 8 characters', () => {
        const result = validatePassword('Pass123');
        expect(result.valid).toBe(false);
        expect(result.message).toMatch(/at least 8 characters/);
    });

    it('should reject passwords without a digit', () => {
        const result = validatePassword('Password');
        expect(result.valid).toBe(false);
        expect(result.message).toMatch(/at least one number/);
    });

    it('should reject empty passwords', () => {
        const result = validatePassword('');
        expect(result.valid).toBe(false);
    });

    it('should accept valid passwords', () => {
        const result = validatePassword('Password123');
        expect(result.valid).toBe(true);
    });
});
