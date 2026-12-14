import { Module } from '@nestjs/common';
import { MiddlewareConsumer, NestModule } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ProdutosModule } from './modules/produtos/produtos.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { UsuariosModule } from './modules/usuarios/usuarios.module';
import { CarrinhosModule } from './modules/carrinhos/carrinhos.module';
import { AuthModule } from './modules/auth/auth.module';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from './core/guards/jwt-auth.guard';
import { RolesGuard } from './core/guards/roles.guards';
import { AuditModule } from './modules/audit/audit.module';
import { AuditMiddleware } from './core/middleware/audit.middleware';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: `${config.get<string>('MONGO_DB_URI')}`,
        dbName: `${config.get<string>('MONGO_DB_NAME')}`,
        onConnectionCreate: (connection: Connection) => {
          connection.on('connected', () => {
            console.log('Banco conectado');
          });
        }
      })
    }),
    ProdutosModule,
    UsuariosModule,
    CarrinhosModule,
    AuthModule,
    AuditModule
  ],
  controllers: [AppController],
  providers: [
    AppService,
    AuditMiddleware,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard
    }
  ]
})
export class AppModule implements NestModule {
  // Aplica o middleware de auditoria a todas as rotas da API.
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(AuditMiddleware).forRoutes('*');
  }
}
