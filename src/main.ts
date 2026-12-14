import { NestFactory } from '@nestjs/core';
import * as express from 'express';
import { join } from 'path';
import { AppModule } from './app.module';
import { MongoExceptionFilter } from './core/exceptions/mongo-exception.filter';
import { setServers } from 'node:dns/promises';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import mongoSanitize from 'express-mongo-sanitize';
import rateLimit from 'express-rate-limit';
import { ValidationPipe } from '@nestjs/common';

// Inicializa a aplicação NestJS e configura seus recursos antes de colocá-la em execução.
async function bootstrap() {
  // Define o servidor DNS usado pelas conexões da aplicação para resolver nomes de domínio.
  setServers(['1.1.1.1']);

  // Cria a instância da aplicação a partir do módulo principal do projeto.
  const app = await NestFactory.create(AppModule);

  // Adiciona "api" como prefixo global de todas as rotas da aplicação.
  app.setGlobalPrefix('api');

  // Configura o CORS, permitindo requisições do frontend definido e enviando credenciais.
  app.enableCors({
    origin: process.env.FRONTEND_URL ?? 'http://localhost:4200',
    credentials: true
  });

  // Adiciona headers de segurança HTTP por meio do Helmet.
  app.use(helmet());

  // Permite que os cookies das requisições sejam lidos e convertidos em propriedades acessíveis.
  app.use(cookieParser());

  // Remove caracteres usados em consultas NoSQL das entradas para reduzir ataques de injeção.
  app.use(mongoSanitize());

  // Aplica validação global: remove campos não definidos, bloqueia dados extras e transforma os tipos.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true
    })
  );

  // Limita a rota de login a 10 requisições por minuto para evitar abusos e tentativas excessivas.
  app.use(
    '/api/auth/login',
    rateLimit({
      windowMs: 60 * 1000,
      max: 10,
      standardHeaders: true,
      legacyHeaders: false
    })
  );

  // Usa um filtro global para tratar erros específicos relacionados ao MongoDB.
  app.useGlobalFilters(new MongoExceptionFilter());

  // Disponibiliza arquivos da pasta "uploads" publicamente pela rota /api/uploads.
  app.use('/api/uploads', express.static(join(process.cwd(), 'uploads')));

  // Coloca a aplicação em execução na porta definida no ambiente ou na porta 3000.
  await app.listen(process.env.PORT ?? 3000);
}

// Executa a função de inicialização sem aguardar o retorno diretamente.
void bootstrap();
