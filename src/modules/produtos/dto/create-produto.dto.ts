import { IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { Transform } from 'class-transformer';
import sanitizeHtml from 'sanitize-html';

/**
 * Remove tags e atributos HTML de um valor recebido pela API.
 * Assim, o nome do produto é armazenado apenas como texto seguro.
 */
function sanitizarNomeProduto(valor: unknown): unknown {
  if (typeof valor !== 'string') {
    // Mantém o valor original para o class-validator identificar o tipo inválido.
    return valor;
  }

  return sanitizeHtml(valor, {
    allowedTags: [],
    allowedAttributes: {}
  });
}

export class CreateProdutoDto {
  @IsString({ message: 'O nome do produto precisa ser um texto' })
  @Transform(({ value }) => sanitizarNomeProduto(value))
  nome!: string;

  @IsNumber()
  preco!: number;

  @IsString({ message: 'A categoria do produto precisa ser um texto' })
  categoria!: string;

  @IsOptional()
  @IsString({ message: 'A imagem do produto precisa ser um texto' })
  imagem?: string;

  @IsString({ message: 'O Codigo precisa ser string' })
  codigo!: string;
  @IsNumber()
  @Min(0)
  estoque!: number;
}
