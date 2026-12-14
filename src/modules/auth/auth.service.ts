import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsuariosService } from '../usuarios/usuarios.service';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Role } from './enums/role.enum';

export type TokenPair = {
  accessToken: string;
  refreshToken: string;
};

export type RefreshPayload = {
  sub: string;
  email: string;
  roles: Role[];
};

@Injectable()
export class AuthService {
  constructor(
    private readonly usuarioService: UsuariosService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService
  ) {}
  // Valida credenciais e cria um novo par de access/refresh tokens.
  async login(email: string, senha: string): Promise<TokenPair> {
    const usuario = await this.usuarioService.buscarPorEmailComSenha(email);
    if (!usuario) throw new UnauthorizedException('Email invalido.');
    if (!usuario.ativo) throw new UnauthorizedException('Conta desativada.');
    const senhaValida = await bcrypt.compare(senha, usuario.senha);
    if (!senhaValida) throw new UnauthorizedException('Senha Invalidada');
    return this.gerarTokens(
      usuario._id.toString(),
      usuario.email,
      usuario.roles
    );
  }

  // Assina tokens de curta duração e salva no banco apenas o hash do refresh token.
  async gerarTokens(
    usuarioId: string,
    email: string,
    roles: Role[]
  ): Promise<TokenPair> {
    const payload = { sub: usuarioId, email, roles };
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.configService.getOrThrow<string>('JWT_SECRET'),
        expiresIn: '15m'
      }),
      this.jwtService.signAsync(payload, {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: '7d'
      })
    ]);
    const refreshTokenHash = await bcrypt.hash(refreshToken, 10);
    await this.usuarioService.atualizarRefreshHash(usuarioId, refreshTokenHash);
    return { accessToken, refreshToken };
  }

  // Valida o refresh token e cria uma nova sessão quando ele ainda está armazenado.
  async renovarSessao(refreshToken: string): Promise<TokenPair> {
    if (!refreshToken)
      throw new UnauthorizedException('Refresh token ausente.');
    let payload: RefreshPayload;
    try {
      payload = await this.jwtService.verifyAsync(refreshToken, {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET')
      });
    } catch {
      throw new UnauthorizedException('Refresh token invalido.');
    }
    const usuario = await this.usuarioService.buscarUsuarioComRefreshHash(
      payload.sub
    );
    if (
      !usuario ||
      !usuario.ativo ||
      !usuario.refreshTokenHash ||
      !(await bcrypt.compare(refreshToken, usuario.refreshTokenHash))
    ) {
      throw new UnauthorizedException('Sessao revogada.');
    }
    return this.gerarTokens(
      usuario._id.toString(),
      usuario.email,
      usuario.roles
    );
  }

  // Remove o refresh token armazenado para encerrar todas as sessões do usuário.
  async logoutGlobal(usuarioId: string): Promise<void> {
    await this.usuarioService.atualizarRefreshHash(usuarioId, null);
  }
}
