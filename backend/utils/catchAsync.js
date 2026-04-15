/**
 * Wraps async route handlers to avoid repetitive try-catch blocks.
 * Automatically passes any error to next() for the global error handler.
 */
const catchAsync = (fn) => {
    return (req, res, next) => {
        fn(req, res, next).catch(next);
    };
};

module.exports = catchAsync;
