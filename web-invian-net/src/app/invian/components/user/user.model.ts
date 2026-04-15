export interface User {
    id: number;
    name: string;
    lastname?: string;
    avatar_url?: string;
}

export const getColorForId = (id: number) => {
    const colors = [
        'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-200',
        'bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-200',
        'bg-zinc-200 text-zinc-600 dark:bg-zinc-700 dark:text-zinc-200',
        'bg-neutral-200 text-neutral-600 dark:bg-neutral-700 dark:text-neutral-200',
        'bg-stone-200 text-stone-600 dark:bg-stone-700 dark:text-stone-200',
        'bg-red-200 text-red-600 dark:bg-red-700 dark:text-red-200',
        'bg-orange-200 text-orange-600 dark:bg-orange-700 dark:text-orange-200',
        'bg-amber-200 text-amber-600 dark:bg-amber-700 dark:text-amber-200',
        'bg-yellow-200 text-yellow-600 dark:bg-yellow-700 dark:text-yellow-200',
        'bg-lime-200 text-lime-600 dark:bg-lime-700 dark:text-lime-200',
        'bg-green-200 text-green-600 dark:bg-green-700 dark:text-green-200',
        'bg-emerald-200 text-emerald-600 dark:bg-emerald-700 dark:text-emerald-200',
        'bg-teal-200 text-teal-600 dark:bg-teal-700 dark:text-teal-200',
        'bg-sky-200 text-sky-600 dark:bg-sky-700 dark:text-sky-200',
        'bg-blue-200 text-blue-600 dark:bg-blue-700 dark:text-blue-200',
        'bg-indigo-200 text-indigo-600 dark:bg-indigo-700 dark:text-indigo-200',
        'bg-violet-200 text-violet-600 dark:bg-violet-700 dark:text-violet-200',
        'bg-purple-200 text-purple-600 dark:bg-purple-700 dark:text-purple-200',
        'bg-fuchsia-200 text-fuchsia-600 dark:bg-fuchsia-700 dark:text-fuchsia-200',
        'bg-pink-200 text-pink-600 dark:bg-pink-700 dark:text-pink-200',
        'bg-rose-200 text-rose-600 dark:bg-rose-700 dark:text-rose-200',
    ];

    // Calculate the index in the color array
    const colorIndex = Math.abs(id) % colors.length;

    // Returns the color corresponding to the ID
    return colors[colorIndex];
};
