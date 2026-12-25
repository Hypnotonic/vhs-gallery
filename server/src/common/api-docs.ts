import { applyDecorators } from '@nestjs/common';
import { ApiProperty, ApiResponse } from '@nestjs/swagger';

/** The body of every error answer. */
export class ErrorDto {
  @ApiProperty({ example: 404 })
  statusCode!: number;

  @ApiProperty({
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
    example: 'Not found',
  })
  message!: string | string[];

  @ApiProperty({ example: 'Not Found', required: false })
  error?: string;
}

const DESCRIPTIONS = {
  400: 'Something in the request is not right',
  401: 'Not logged in',
  403: 'Not allowed',
  404: 'Not found, or it belongs to somebody else',
  409: 'It clashes with what is already there',
  413: 'The file is too large, or there is no space left',
  422: 'The email was not sent',
  429: 'Too many tries',
};

export const ApiErrors = (...codes: (keyof typeof DESCRIPTIONS)[]) =>
  applyDecorators(
    ...codes.map((status) =>
      ApiResponse({
        status,
        description: DESCRIPTIONS[status],
        type: ErrorDto,
      }),
    ),
  );
