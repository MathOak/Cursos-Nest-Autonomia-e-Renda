import { Module } from '@nestjs/common';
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
    AuthModule
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard
    }
  ]
})
export class AppModule {}
