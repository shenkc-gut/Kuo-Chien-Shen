/**
 * Parses a value string (e.g., "$1,500 - $2,000 USD") to extract the first number for sorting.
 * @param value The string value to parse.
 * @returns The first number found in the string, or 0 if none is found.
 */
export const parseValueForSorting = (value: string): number => {
    if (!value) return 0;
    // Remove commas to correctly parse numbers like "1,500"
    const cleanedValue = value.replace(/,/g, '');
    const numbers = cleanedValue.match(/\d+/g);
    return numbers ? parseInt(numbers[0], 10) : 0;
};

/**
 * Parses a value string (e.g., "$1,500 - $2,000 USD") and returns the low and high values of the range.
 * @param value The string value to parse.
 * @returns A tuple with the low and high values, or [0, 0] if not found.
 */
export const parseValueRange = (value: string): [number, number] => {
    if (!value) return [0, 0];
    
    // Remove commas to correctly parse numbers like "1,500"
    const cleanedValue = value.replace(/,/g, '');
    const numbers = cleanedValue.match(/\d+/g);

    if (!numbers) return [0, 0];

    const numericValues = numbers.map(n => parseInt(n, 10));
    
    if (numericValues.length === 1) {
        return [numericValues[0], numericValues[0]];
    }
    
    if (numericValues.length > 1) {
      return [Math.min(...numericValues), Math.max(...numericValues)];
    }

    return [0, 0];
};


/**
 * Calculates the average numerical value from a string like "$1,500 - $2,000 USD".
 * @param value The string value to parse.
 * @returns The average of the numbers found, or 0.
 */
export const calculateAverageValue = (value: string): number => {
    if (!value) return 0;
    // Remove commas to correctly parse numbers like "1,500"
    const cleanedValue = value.replace(/,/g, '');
    const numbers = cleanedValue.match(/\d+/g);
    if (!numbers) return 0;

    const numericValues = numbers.map(n => parseInt(n, 10));
    if (numericValues.length === 0) return 0;

    const sum = numericValues.reduce((acc, curr) => acc + curr, 0);
    return sum / numericValues.length;
};