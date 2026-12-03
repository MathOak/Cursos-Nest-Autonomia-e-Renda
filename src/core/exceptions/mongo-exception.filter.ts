import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Logger
} from '@nestjs/common';
import { Response } from 'express';
import { Error as MongooseError, mongo } from 'mongoose';

@Catch(
  mongo.MongoServerError,
  MongooseError.CastError,
  MongooseError.ValidationError
)
export class MongoExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('MongoExceptionFilter');
  catch(
    exception:
      | mongo.MongoServerError
      | MongooseError.CastError
      | MongooseError.ValidationError,
    host: ArgumentsHost
  ) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Erro interno ao processar operação no banco.';
    if (
      exception instanceof mongo.MongoServerError &&
      exception.code === 11000
    ) {
      status = HttpStatus.CONFLICT;
      const keyValue: unknown = exception.keyValue;
      const campo =
        keyValue && typeof keyValue === 'object'
          ? Object.keys(keyValue)[0]
          : undefined;
      message = `O valor informado para '${campo}' já está cadastrado.`;
    } else if (exception instanceof MongooseError.CastError) {
      status = HttpStatus.BAD_REQUEST;
      message = `Identificador inválido: '${exception.value}'.`;
    } else if (exception instanceof MongooseError.ValidationError) {
      status = HttpStatus.UNPROCESSABLE_ENTITY;
      message = Object.values(exception.errors)
        .map((e) => e.message)
        .join('; ');
    }
    this.logger.error(exception.message, exception.stack); // Stack trace fica apenas no servidor
    response.status(status).json({
      statusCode: status,
      message,
      timestamp: new Date().toISOString()
    });
  }
}
