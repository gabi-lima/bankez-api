import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { CreateUserDto } from '../users/dto/create-user.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  private signTokens(user: { id: string; email: string; role: string }) {
    const accessToken = this.jwt.sign(
      { sub: user.id, email: user.email, role: user.role },
      {
        secret: this.config.get('JWT_SECRET'),
        expiresIn: this.config.get('JWT_EXPIRES_IN') || '15m',
      },
    );

    const refreshToken = this.jwt.sign(
      { sub: user.id, email: user.email, role: user.role },
      {
        secret: this.config.get('JWT_REFRESH_SECRET'),
        expiresIn: this.config.get('JWT_REFRESH_EXPIRES_IN') || '7d',
      },
    );

    return { accessToken, refreshToken };
  }

  async register(dto: CreateUserDto) {
    const exists = await this.users.findByEmail(dto.email);
    if (exists) throw new ConflictException('E-mail já em uso');
    const user = await this.users.create(dto);
    const tokens = this.signTokens({ id: user.id, email: user.email, role: user.role });
    return { user, ...tokens };
  }

  async login(email: string, password: string) {
    const user = await this.users.findByEmail(email);
    if (!user) throw new UnauthorizedException('Credenciais inválidas');

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Credenciais inválidas');

    const tokens = this.signTokens({ id: user.id, email: user.email, role: user.role });
    const safeUser = { id: user.id, name: user.name, email: user.email, role: user.role };
    return { user: safeUser, ...tokens };
  }

  async refresh(payload: { sub: string; email: string; role: string }) {
    return this.signTokens({ id: payload.sub, email: payload.email, role: payload.role });
  }
}
