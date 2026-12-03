import { Global, Module } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { createConnection } from 'mongoose';
import { UsuarioSchema } from '../usuarios/schemas/usuarios.schema';
import { CarrinhosModule } from './carrinhos.module';
import { CarrinhosService } from './carrinhos.service';

jest.mock('./dto/update-carrinho.dto', () => ({
  UpdateCarrinhoDto: class UpdateCarrinhoDto {}
}));

const connection = createConnection();

@Global()
@Module({
  providers: [{ provide: getConnectionToken(), useValue: connection }],
  exports: [getConnectionToken()]
})
class TestConnectionModule {}

describe('CarrinhosService', () => {
  let service: CarrinhosService;
  let module: TestingModule;

  beforeEach(async () => {
    module = await Test.createTestingModule({
      imports: [TestConnectionModule, CarrinhosModule]
    }).compile();

    service = module.get<CarrinhosService>(CarrinhosService);
  });

  afterEach(async () => {
    await module.close();
  });

  afterAll(async () => {
    await connection.close();
  });

  it('resolves the registered product and cart models', () => {
    expect(service.produtoModel).toBe(connection.model('Produto'));
    expect(service.carrinhoModel).toBe(connection.model('Carrinho'));
  });

  it('populates usuario using the registered user schema', async () => {
    expect(service.usuarioModel.schema).toBe(UsuarioSchema);

    const usuario = new service.usuarioModel({
      nome: 'Cliente',
      email: 'cliente@example.com'
    });
    const carrinho = new service.carrinhoModel({ usuario: usuario._id });
    const query = service.usuarioModel.find();
    jest.spyOn(query, 'exec').mockResolvedValue([usuario]);
    jest.spyOn(service.usuarioModel, 'find').mockReturnValue(query);

    await carrinho.populate('usuario', 'nome email');

    expect(carrinho.get('usuario')).toMatchObject({
      nome: 'Cliente',
      email: 'cliente@example.com'
    });
  });
});
