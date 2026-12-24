import { INestApplication } from '@nestjs/common';
import cookieParser from 'cookie-parser';

/** Everything the application needs besides its modules; tests use it too. */
export function setup(app: INestApplication): void {
  app.use(cookieParser());
}
