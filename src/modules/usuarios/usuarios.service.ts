import { Injectable } from '@nestjs/common';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import { Usuario, UsuarioDocument } from './schemas/usuarios.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

@Injectable()
export class UsuariosService {
  constructor(
    @InjectModel(Usuario.name)
    readonly usuarioModel: Model<Usuario>
  ) {}
  // Cria o usuário e registra o momento inicial de consentimento LGPD.
  async create(createUsuarioDto: CreateUsuarioDto): Promise<UsuarioDocument> {
    return await this.usuarioModel.create({
      ...createUsuarioDto,
      dataConsentimento: new Date()
    });
  }

  async findAll() {
    return await this.usuarioModel.find().exec();
  }

  findOne(id: number) {
    return `This action returns a #${id} usuario`;
  }

  // Busca apenas os campos necessários para autenticar e decidir o acesso.
  async buscarPorEmailComSenha(email: string): Promise<UsuarioDocument | null> {
    return await this.usuarioModel
      .findOne({ email })
      .select('_id nome email senha roles ativo refreshTokenHash')
      .exec();
  }

  // Atualiza ou limpa o hash da sessão armazenada no usuário.
  async atualizarRefreshHash(
    usuarioId: string,
    hash: string | null
  ): Promise<void> {
    await this.usuarioModel
      .findByIdAndUpdate(usuarioId, { refreshTokenHash: hash })
      .exec();
  }

  // Recupera o usuário e o hash atual da sessão para validar a renovação.
  async buscarUsuarioComRefreshHash(
    usuarioId: string
  ): Promise<UsuarioDocument | null> {
    return await this.usuarioModel
      .findById(usuarioId)
      .select('_id email roles ativo refreshTokenHash')
      .exec();
  }

  // Anonimiza dados pessoais, preservando o identificador de pedidos históricos.
  async exercerDireitoEsquecimento(usuarioId: string): Promise<void> {
    await this.usuarioModel.findByIdAndUpdate(usuarioId, {
      nome: 'USUARIO_ANONIMIZADO',
      email: `anon_${usuarioId}@removido.lgpd`,
      cpf: null,
      enderecoEntrega: null,
      refreshTokenHash: null,
      ativo: false,
      dataExclusao: new Date()
    });
  }

  update(id: number, updateUsuarioDto: UpdateUsuarioDto) {
    return `This action updates a #${id} ${updateUsuarioDto.nome} usuario`;
  }

  remove(id: number) {
    return `This action removes a #${id} usuario`;
  }
}
