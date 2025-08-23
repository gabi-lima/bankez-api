import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.get<string>('JWT_REFRESH_SECRET')!, // força existir
      passReqToCallback: true, // agora pode
    });
  }

  async validate(req: Request, payload: { sub: string; email: string; role: string }) {
    // aqui você tem acesso ao request se quiser cookies
    // const refreshToken = req?.cookies?.refresh_token;
    return payload;
  }
}
