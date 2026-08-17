/**
 * Reusable password validation utility.
 * Enforces consistent password rules across the entire application:
 *   - Minimum 8 characters
 *   - At least 1 digit
 */

const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_DIGIT_REGEX = /\d/;

const validatePassword = (password) => {
    if (!password || typeof password !== 'string') {
        return { valid: false, message: 'Password is required.' };
    }
    if (password.length < PASSWORD_MIN_LENGTH) {
        return { valid: false, message: `Password must be at least ${PASSWORD_MIN_LENGTH} characters.` };
    }
    if (!PASSWORD_DIGIT_REGEX.test(password)) {
        return { valid: false, message: 'Password must contain at least one number.' };
    }
    return { valid: true };
};

module.exports = { validatePassword, PASSWORD_MIN_LENGTH };
