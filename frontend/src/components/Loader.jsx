const Loader = ({ fullScreen = false, size = 'md', text = 'Loading...' }) => {
    const sizes = { sm: 'w-5 h-5', md: 'w-9 h-9', lg: 'w-14 h-14' };

    const spinner = (
        <div className="flex flex-col items-center justify-center gap-3">
            <div className={`${sizes[size]} relative`}>
                <div className={`${sizes[size]} rounded-full border-4 border-yellow-100`} />
                <div className={`${sizes[size]} rounded-full border-4 border-transparent border-t-yellow-400 absolute inset-0 animate-spin`} />
            </div>
            {text && <p className="text-sm text-gray-500 font-medium">{text}</p>}
        </div>
    );

    if (fullScreen) {
        return (
            <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-50 flex items-center justify-center">
                <div className="bg-white rounded-2xl p-8 shadow-xl border border-gray-200">
                    {spinner}
                </div>
            </div>
        );
    }

    return (
        <div className="flex items-center justify-center py-16">
            {spinner}
        </div>
    );
};

export const SkeletonCard = () => (
    <div className="card overflow-hidden">
        <div className="skeleton aspect-[16/10] w-full" />
        <div className="p-4 space-y-3">
            <div className="skeleton h-4 w-3/4 rounded" />
            <div className="skeleton h-3 w-1/2 rounded" />
            <div className="flex justify-between items-center pt-2">
                <div className="skeleton h-4 w-16 rounded" />
                <div className="skeleton h-5 w-20 rounded" />
            </div>
        </div>
    </div>
);

export default Loader;
