import {
  Body,
  Controller,
  Post,
  Req,
  Res,
  UnauthorizedException
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { Public } from '../../core/decorators/public.decorator';
import type { Request, Response } from 'express';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  // Autentica o usuário e envia o refresh token em cookie HttpOnly.
  async login(
    @Body() body: { email: string; senha: string },
    @Res({ passthrough: true }) res: Response
  ): Promise<{ accessToken: string }> {
    const { accessToken, refreshToken } = await this.authService.login(
      body.email,
      body.senha
    );
    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });
    return { accessToken };
  }

  @Public()
  @Post('refresh')
  // Lê o refresh token do cookie e emite um novo access token.
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response
  ): Promise<{ accessToken: string }> {
    const refreshToken = req.cookies?.refresh_token as string | undefined;
    if (!refreshToken) throw new UnauthorizedException('Refresh token ausente.');
    const tokens = await this.authService.renovarSessao(refreshToken);
    res.cookie('refresh_token', tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });
    return { accessToken: tokens.accessToken };
  }

  @Post('logout')
  // Revoga todas as sessões do usuário e remove o cookie.
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response
  ): Promise<{ message: string }> {
    const usuarioId = req.user?.usuarioId;
    if (!usuarioId) {
      throw new UnauthorizedException('Usuario nao autenticado.');
    }
    await this.authService.logoutGlobal(usuarioId);
    res.clearCookie('refresh_token');
    return { message: 'Sessoes encerradas com sucesso.' };
  }
}
