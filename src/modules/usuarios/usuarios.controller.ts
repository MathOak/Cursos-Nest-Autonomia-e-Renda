import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Req,
  UnauthorizedException
} from '@nestjs/common';
import { UsuariosService } from './usuarios.service';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import { Public } from '../../core/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../auth/enums/role.enum';
import type { Request } from 'express';

@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  @Post()
  async create(@Body() createUsuarioDto: CreateUsuarioDto) {
    return await this.usuariosService.create(createUsuarioDto);
  }
  @Public()
  @Post('cadastro')
  async cadastro(@Body() createUsuarioDto: CreateUsuarioDto) {
    return await this.usuariosService.create(createUsuarioDto);
  }

  @Get()
  @Roles(Role.ADMIN)
  async findAll() {
    return await this.usuariosService.findAll();
  }

  @Delete('meus-dados')
  // Método usado pelo titular para anonimizar seus dados pessoais.
  async exercerdireitoEsquecimento(
    @Req() req: Request
  ): Promise<{ message: string }> {
    const usuarioId = req.user?.usuarioId;
    if (!usuarioId) {
      throw new UnauthorizedException('Usuario nao autenticado.');
    }
    await this.usuariosService.exercerDireitoEsquecimento(usuarioId);
    return { message: 'Dados pessoais anonimizados conforme a LGPD.' };
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usuariosService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateUsuarioDto: UpdateUsuarioDto) {
    return this.usuariosService.update(+id, updateUsuarioDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.usuariosService.remove(+id);
  }
}
