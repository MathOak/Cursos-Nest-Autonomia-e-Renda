// produtos/produtos.services.ts
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { existsSync, mkdirSync, unlinkSync } from 'fs';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import sharp from 'sharp';
import { ProdutosService } from './produtos.service';
import { CreateProdutoDto } from './dto/create-produto.dto';
import { UpdateProdutoDto } from './dto/update-produto.dto';
import { FiltroProdutoDto } from './dto/filtro-produto.dto';
import { RolesGuard } from '../../core/guards/roles.guards';
import { Public } from '../../core/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../auth/enums/role.enum';

const ensureUploadDir = (): string => {
  const uploadDir = join(process.cwd(), 'uploads', 'produtos');
  if (!existsSync(uploadDir)) {
    mkdirSync(uploadDir, { recursive: true });
  }
  return uploadDir;
};

const deleteFileIfExists = (filePath?: string | null): void => {
  if (!filePath) {
    return;
  }

  const absolutePath = join(process.cwd(), filePath.replace(/^\//, ''));
  if (existsSync(absolutePath)) {
    unlinkSync(absolutePath);
  }
};

@Controller('produtos')
export class ProdutosController {
  constructor(private readonly produtosService: ProdutosService) {}

  @Public()
  @Get()
  async findAll(@Query() filtros: FiltroProdutoDto) {
    return await this.produtosService.findAll(filtros);
  }

  @Get('filtrar')
  @Public()
  filterByCategory(@Query('categoria') categoria: string) {
    console.log(`Filtrando por: ${categoria}`);
    return this.produtosService.findAllByCategory(categoria);
  }
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.produtosService.findOne(id);
  }

  @Post()
  @Roles(Role.ADMIN, Role.OPERADOR)
  @HttpCode(201)
  async create(@Body() createProdutoDto: CreateProdutoDto) {
    return await this.produtosService.createOne(createProdutoDto);
  }

  // Fluxo padrão: arquivos até 5MB. Limite pequeno para evitar peso excessivo.
  @Post(':id/imagem')
  @Roles(Role.ADMIN, Role.OPERADOR)
  @UseInterceptors(
    FileInterceptor('imagem', {
      limits: {
        fileSize: 5 * 1024 * 1024
      },
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          const uploadDir = ensureUploadDir();
          cb(null, uploadDir);
        },
        filename: (_req, file, cb) => {
          const uniqueName = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
          const extension = extname(file.originalname);
          cb(null, `${uniqueName}${extension}`);
        }
      }),
      fileFilter: (_req, file, cb) => {
        // Aceita somente imagens para evitar upload de arquivos que não são fotos.
        const formatosAceitos = /image\/(jpg|jpeg|png|gif|webp)/;
        if (!formatosAceitos.test(file.mimetype)) {
          cb(new BadRequestException('Formato de imagem inválido'), false);
          return;
        }
        cb(null, true);
      }
    })
  )
  async uploadImagem(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File
  ) {
    if (!file) {
      return;
    }

    const produtoExistente = await this.produtosService.findOne(id);
    if (!produtoExistente) {
      return;
    }

    // Remove a imagem antiga antes de substituir para não deixar arquivos órfãos.
    deleteFileIfExists(produtoExistente.imagem);

    const uploadDir = ensureUploadDir();
    const nomeArquivo = `${Date.now()}-${Math.random().toString(16).slice(2)}.webp`;
    const caminhoArquivo = join(uploadDir, nomeArquivo);

    try {
      // O Sharp redimensiona e converte para WebP para reduzir o tamanho da imagem.
      await sharp(file.path)
        .resize(800, 800, {
          fit: 'inside',
          withoutEnlargement: true
        })
        .webp({ quality: 80 })
        .toFile(caminhoArquivo);
    } catch {
      return;
    }

    const imagemUrl = `/uploads/produtos/${nomeArquivo}`;
    return this.produtosService.updateOnePartial(id, { imagem: imagemUrl });
  }

  // Fluxo específico para imagens maiores, com limite mais alto e ajuste de qualidade.
  @Post(':id/imagem-grande')
  @Roles(Role.ADMIN, Role.OPERADOR)
  @UseInterceptors(
    FileInterceptor('imagem', {
      limits: {
        fileSize: 20 * 1024 * 1024
      },
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          const uploadDir = ensureUploadDir();
          cb(null, uploadDir);
        },
        filename: (_req, file, cb) => {
          const uniqueName = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
          const extension = extname(file.originalname);
          cb(null, `${uniqueName}${extension}`);
        }
      }),
      fileFilter: (_req, file, cb) => {
        const formatosAceitos = /image\/(jpg|jpeg|png|gif|webp)/;
        if (!formatosAceitos.test(file.mimetype)) {
          cb(new BadRequestException('Formato de imagem inválido'), false);
          return;
        }
        cb(null, true);
      }
    })
  )
  async uploadImagemGrande(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File
  ) {
    if (!file) {
      return;
    }

    const produtoExistente = await this.produtosService.findOne(id);
    if (!produtoExistente) {
      return;
    }
    deleteFileIfExists(produtoExistente.imagem);

    const uploadDir = ensureUploadDir();
    const nomeArquivo = `${Date.now()}-${Math.random().toString(16).slice(2)}.webp`;
    const caminhoArquivo = join(uploadDir, nomeArquivo);

    await sharp(file.path)
      .resize(1200, 1200, {
        fit: 'inside',
        withoutEnlargement: true
      })
      .webp({ quality: 75 })
      .toFile(caminhoArquivo);

    const imagemUrl = `/uploads/produtos/${nomeArquivo}`;
    return this.produtosService.updateOnePartial(id, { imagem: imagemUrl });
  }

  // Remove a imagem do produto e apaga o arquivo físico do disco.
  @Delete(':id/imagem')
  @Roles(Role.ADMIN, Role.OPERADOR)
  @HttpCode(204)
  async removeImagem(@Param('id') id: string): Promise<void> {
    const produto = await this.produtosService.findOne(id);
    if (!produto) {
      return;
    }
    deleteFileIfExists(produto.imagem);
    this.produtosService.updateOnePartial(id, { imagem: null });
  }

  @Put(':id')
  @Roles(Role.ADMIN, Role.OPERADOR)
  update(@Param('id') id: string, @Body() dto: UpdateProdutoDto) {
    return this.produtosService.updateOne(id, dto);
  }

  @Patch('finalizar-compra/:id')
  @Roles(Role.ADMIN, Role.OPERADOR)
  async finalizarCompra(@Param('id') id: string) {
    return await this.produtosService.updateProductWhenFinished(id);
  }

  @Patch('desativar/:id')
  @Roles(Role.ADMIN, Role.OPERADOR)
  async desativarProduto(@Param('id') id: string) {
    return await this.produtosService.updateProductDisable(id);
  }

  @Patch('ativar/:id')
  @Roles(Role.ADMIN, Role.OPERADOR)
  async ativarProduto(@Param('id') id: string) {
    return await this.produtosService.updateProductActive(id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.OPERADOR)
  async updatePartial(
    @Param('id') id: string,
    @Body() dto: Partial<UpdateProdutoDto>
  ) {
    return await this.produtosService.updateOnePartial(id, dto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN, Role.OPERADOR)
  @HttpCode(204)
  async softDelete(@Param('id') id: string): Promise<void> {
    await this.produtosService.updateProductDisable(id);
  }

  @Delete('hard/:id')
  @Roles(Role.ADMIN)
  @HttpCode(204)
  async hardDelete(@Param('id') id: string): Promise<void> {
    await this.produtosService.remove(id);
  }
}
