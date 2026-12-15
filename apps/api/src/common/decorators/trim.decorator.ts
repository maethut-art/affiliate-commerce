import { Transform } from 'class-transformer';

/** Trims string input before validation, so "   " fails @MinLength / @IsNotEmpty like an empty value. */
export const Trim = () => Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));
