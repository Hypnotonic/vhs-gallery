import { applyDecorators } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsISO8601,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/** Text in one line, trimmed and never empty. */
export const Text = (max: number, example: string) =>
  applyDecorators(
    ApiProperty({ example, maxLength: max }),
    Transform(trim),
    IsString(),
    IsNotEmpty(),
    MaxLength(max),
  );

/** Text of several lines, trimmed and never empty. */
export const LongText = (max: number) =>
  applyDecorators(
    ApiProperty({ maxLength: max }),
    Transform(trim),
    IsString(),
    IsNotEmpty(),
    MaxLength(max),
  );

/** A day without a time. */
export const Day = () =>
  applyDecorators(
    Matches(/^\d{4}-\d\d-\d\d$/, { message: 'Pick a full date.' }),
    IsISO8601({ strict: true }, { message: 'There is no such date.' }),
  );

export const Email = () =>
  applyDecorators(
    ApiProperty({ example: 'anna@example.com' }),
    Transform((params) => {
      const value: unknown = trim(params);
      return typeof value === 'string' ? value.toLowerCase() : value;
    }),
    IsEmail({}, { message: 'This email looks incomplete.' }),
    MaxLength(254),
  );

/** A password somebody chooses. */
export const NewPassword = () =>
  applyDecorators(
    ApiProperty({ minLength: 8, maxLength: 200 }),
    IsString(),
    MinLength(8, { message: 'The password needs at least 8 characters.' }),
    MaxLength(200),
  );
