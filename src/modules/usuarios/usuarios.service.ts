import { Injectable } from '@nestjs/common';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import { Usuario } from './schemas/usuarios.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

@Injectable()
export class UsuariosService {
  constructor(
    @InjectModel(Usuario.name)
    readonly usuarioModel: Model<Usuario>
  ) {}
  async create(createUsuarioDto: CreateUsuarioDto) {
    return await this.usuarioModel.create(createUsuarioDto);
  }

  async findAll() {
    return await this.usuarioModel.find().exec();
  }

  findOne(id: number) {
    return `This action returns a #${id} usuario`;
  }

  async buscarPorEmailComSenha(email: string) {
    return await this.usuarioModel
      .findOne({ email })
      .select('_id nome email senha roles')
      .exec();
  }

  update(id: number, updateUsuarioDto: UpdateUsuarioDto) {
    return `This action updates a #${id} ${updateUsuarioDto.nome} usuario`;
  }

  remove(id: number) {
    return `This action removes a #${id} usuario`;
  }
}
