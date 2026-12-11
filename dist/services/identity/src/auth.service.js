"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const common_2 = require("../../../libs/common/src/index.js");
const typeorm_2 = require("typeorm");
const user_entity_1 = require("./user.entity");
let AuthService = class AuthService {
    users;
    constructor(users) {
        this.users = users;
    }
    async onApplicationBootstrap() {
        if ((await this.users.count()) > 0)
            return;
        const email = process.env.ADMIN_EMAIL ?? 'admin@shop.local';
        const password = process.env.ADMIN_PASSWORD ?? 'Admin@12345';
        await this.users.save(this.users.create({ email, passwordHash: (0, common_2.hashPassword)(password), role: 'admin' }));
        console.log(JSON.stringify({ event: 'admin-seeded', email }));
    }
    async register(dto) {
        const existing = await this.users.findOne({ where: { email: dto.email } });
        if (existing)
            throw new common_1.ConflictException('email already registered');
        const isFirstUser = (await this.users.count()) === 0;
        const user = await this.users.save(this.users.create({
            email: dto.email,
            passwordHash: (0, common_2.hashPassword)(dto.password),
            role: isFirstUser ? 'admin' : 'user',
        }));
        return this.toProfile(user);
    }
    async login(dto) {
        const user = await this.users.findOne({ where: { email: dto.email } });
        if (!user || !(0, common_2.verifyPassword)(dto.password, user.passwordHash)) {
            throw new common_1.UnauthorizedException('invalid credentials');
        }
        const secret = process.env.JWT_SECRET;
        if (!secret)
            throw new common_1.UnauthorizedException('JWT_SECRET is not configured');
        const accessToken = (0, common_2.signToken)({ sub: user.id, email: user.email, role: user.role }, secret, process.env.JWT_TTL ?? '1h');
        return { accessToken, tokenType: 'Bearer', ...this.toProfile(user) };
    }
    async profile(userId) {
        const user = await this.users.findOne({ where: { id: userId } });
        if (!user)
            throw new common_1.UnauthorizedException('unknown user');
        return this.toProfile(user);
    }
    toProfile(user) {
        return { id: user.id, email: user.email, role: user.role };
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], AuthService);
