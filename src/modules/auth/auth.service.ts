import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsuariosService } from '../usuarios/usuarios.service';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(
    private readonly usuarioService: UsuariosService,
    private readonly jwtService: JwtService
  ) {}
  async login(email: string, senha: string) {
    const usuario = await this.usuarioService.buscarPorEmailComSenha(email);
    if (!usuario) throw new UnauthorizedException('Email invalido.');
    const senhaValida = await bcrypt.compare(senha, usuario.senha);
    if (!senhaValida) throw new UnauthorizedException('Senha Invalidada');
    console.log(usuario);

    const payload = {
      sub: usuario._id,
      email: usuario.email,
      roles: usuario.roles
    };
    return { accesToken: await this.jwtService.signAsync(payload) };
  }
}
