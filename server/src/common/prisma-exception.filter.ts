import {
  ArgumentsHost,
  Catch,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { Prisma } from '../../generated/prisma/client';

const RESPONSES: Record<string, [HttpStatus, string]> = {
  P2002: [HttpStatus.CONFLICT, 'This already exists'],
  P2003: [HttpStatus.CONFLICT, 'This is linked to other data'],
  P2025: [HttpStatus.NOT_FOUND, 'Not found'],
};

/** Safety net for database errors that services did not catch themselves. */
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter extends BaseExceptionFilter {
  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const known = RESPONSES[exception.code];
    super.catch(
      known
        ? new HttpException(
            { statusCode: known[0], message: known[1] },
            known[0],
          )
        : exception,
      host,
    );
  }
}
