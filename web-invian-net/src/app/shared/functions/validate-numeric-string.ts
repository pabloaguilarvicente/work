export function validateNumericString(data: string): string {
    let aux = '';
    for (const key of data) {
        if (isNumeric(key)) aux += key;
    }
    return aux;
}

export const isNumeric = (num: number | string) => {
    return (typeof num === 'number' || (typeof num === 'string' && num.trim() !== '')) && !isNaN(num as number);
};

export const isDecimalSeparator = (data: string | null) => {
    return data ? data.includes(',') || data.includes('.') : true;
};
