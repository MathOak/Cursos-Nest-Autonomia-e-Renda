import { Injectable, NestMiddleware } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { NextFunction, Request, Response } from 'express';
import { Model } from 'mongoose';
import { AuditLog } from '../../modules/audit/schemas/audit-log.schema';

@Injectable()
export class AuditMiddleware implements NestMiddleware {
  constructor(
    @InjectModel(AuditLog.name)
    private readonly auditModel: Model<AuditLog>
  ) {}

  // Registra usuário, ação, IP e horário de cada requisição sensível.
  async use(req: Request, _res: Response, next: NextFunction): Promise<void> {
    // Usa a tipagem global de Express.User criada para o JWT da aplicação.
    const userId: string =
      typeof req.user?.usuarioId === 'string' ? req.user.usuarioId : 'ANONIMO';
    await this.auditModel.create({
      userId,
      action: `${req.method} ${req.originalUrl}`,
      ip: req.ip,
      timestamp: new Date()
    });
    next();
  }
}
