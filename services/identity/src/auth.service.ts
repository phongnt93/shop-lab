import {
  ConflictException,
  Injectable,
  OnApplicationBootstrap,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { hashPassword, signToken, verifyPassword } from '@shop/common';
import { Repository } from 'typeorm';
import { LoginDto, RegisterDto } from './dto';
import { User } from './user.entity';

@Injectable()
export class AuthService implements OnApplicationBootstrap {
  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if ((await this.users.count()) > 0) return;
    const email = process.env.ADMIN_EMAIL ?? 'admin@shop.local';
    const password = process.env.ADMIN_PASSWORD ?? 'Admin@12345';
    await this.users.save(
      this.users.create({ email, passwordHash: hashPassword(password), role: 'admin' }),
    );
    console.log(JSON.stringify({ event: 'admin-seeded', email }));
  }

  async register(dto: RegisterDto) {
    const existing = await this.users.findOne({ where: { email: dto.email } });
    if (existing) throw new ConflictException('email already registered');
    const isFirstUser = (await this.users.count()) === 0;
    const user = await this.users.save(
      this.users.create({
        email: dto.email,
        passwordHash: hashPassword(dto.password),
        role: isFirstUser ? 'admin' : 'user',
      }),
    );
    return this.toProfile(user);
  }

  async login(dto: LoginDto) {
    const user = await this.users.findOne({ where: { email: dto.email } });
    if (!user || !verifyPassword(dto.password, user.passwordHash)) {
      throw new UnauthorizedException('invalid credentials');
    }
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new UnauthorizedException('JWT_SECRET is not configured');
    const accessToken = signToken(
      { sub: user.id, email: user.email, role: user.role },
      secret,
      process.env.JWT_TTL ?? '1h',
    );
    return { accessToken, tokenType: 'Bearer', ...this.toProfile(user) };
  }

  async profile(userId: string) {
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('unknown user');
    return this.toProfile(user);
  }

  private toProfile(user: User) {
    return { id: user.id, email: user.email, role: user.role };
  }
}
