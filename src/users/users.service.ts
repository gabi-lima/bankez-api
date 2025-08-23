import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  private userSelect = { id: true, name: true, email: true, role: true, createdAt: true, updatedAt: true };

  async create(dto: CreateUserDto) {
    const exists = await this.prisma.user.findUnique({
      where: { email: dto.email },
      select: { id: true },
    });

    if (exists) {
      throw new ConflictException('E-mail já está em uso');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    return this.prisma.user.create({
      data: {
        name: dto.name,
        email: dto.email,
        passwordHash,
        role: 'user', // força user por padrão
      },
      select: this.userSelect, // nunca retorna senha
    });
  }


  async findAll(page = 1, pageSize = 20) {
    const skip = (page - 1) * pageSize;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({ skip, take: pageSize, orderBy: { createdAt: 'desc' }, select: this.userSelect }),
      this.prisma.user.count(),
    ]);
    return { items, page, pageSize, total };
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: this.userSelect });
    if (!user) throw new NotFoundException('Usuário não encontrado');
    return user;
  }

  async update(id: string, dto: UpdateUserDto) {
    // se trocar e-mail, checa unicidade
    if (dto.email) {
      const exists = await this.prisma.user.findUnique({ where: { email: dto.email }, select: { id: true } });
      if (exists && exists.id !== id) throw new ConflictException('E-mail já está em uso');
    }

    const data: any = { name: dto.name, email: dto.email, role: dto.role };
    if (dto.password) data.passwordHash = await bcrypt.hash(dto.password, 10);

    try {
      return await this.prisma.user.update({ where: { id }, data, select: this.userSelect });
    } catch {
      throw new NotFoundException('Usuário não encontrado');
    }
  }

  async remove(id: string) {
    try {
      await this.prisma.user.delete({ where: { id } });
      return { ok: true };
    } catch {
      throw new NotFoundException('Usuário não encontrado');
    }
  }

  async findByEmail(email: string) {
  return this.prisma.user.findUnique({ where: { email } });
  } 

  async updateRole(id: string, role: string) {
  return this.prisma.user.update({
      where: { id },
      data: { role },
      select: this.userSelect,
    });
  }
}
