import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  Logger,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { AuthResponseDto } from './dto/auth-response.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import * as bcrypt from 'bcrypt';
import { User, UserRole, UserStatus } from '@prisma/client';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  tokenFamily?: string;
}

export interface TokenMetadata {
  userAgent?: string;
  ipAddress?: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly saltRounds = 10;
  private readonly fallbackEmailDir: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {
    this.fallbackEmailDir = this.configService.get<string>('FALLBACK_EMAIL_DIR') || './.fallback/emails';
    if (!fs.existsSync(this.fallbackEmailDir)) {
      fs.mkdirSync(this.fallbackEmailDir, { recursive: true });
    }
  }

  /**
   * Register a new user
   */
  async register(registerDto: RegisterDto, metadata?: TokenMetadata): Promise<AuthResponseDto> {
    const { email, password, firstName, lastName, phone, role } = registerDto;

    try {
      const existingUser = await this.prisma.user.findUnique({
        where: { email: email.toLowerCase() },
      });

      if (existingUser) {
        throw new ConflictException('User with this email already exists');
      }

      const hashedPassword = await this.hashPassword(password);

      const emailVerificationToken = crypto.randomBytes(32).toString('hex');
      const emailVerificationExpires = new Date();
      emailVerificationExpires.setHours(emailVerificationExpires.getHours() + 24);

      const user = await this.prisma.user.create({
        data: {
          email: email.toLowerCase(),
          password: hashedPassword,
          firstName,
          lastName,
          phone,
          role: role || UserRole.CUSTOMER,
          status: UserStatus.PENDING_VERIFICATION,
          verificationToken: emailVerificationToken,
          verificationExpires: emailVerificationExpires,
        },
      });

      await this.sendVerificationEmail(user.email, emailVerificationToken);

      const tokenFamily = this.generateTokenFamily();
      const tokens = await this.generateTokens(user, tokenFamily);
      await this.saveRefreshToken(user.id, tokens.refreshToken, tokenFamily, metadata);

      this.logger.log(`User registered successfully: ${user.email}`);

      return {
        user: this.sanitizeUser(user),
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      };
    } catch (error) {
      if (error instanceof ConflictException) {
        throw error;
      }
      this.logger.error('Registration failed', error);
      throw new InternalServerErrorException('Failed to register user');
    }
  }

  /**
   * Login user
   */
  async login(loginDto: LoginDto, metadata?: TokenMetadata): Promise<AuthResponseDto> {
    const { email, password } = loginDto;

    try {
      const user = await this.prisma.user.findUnique({
        where: { email: email.toLowerCase() },
      });

      if (!user) {
        throw new UnauthorizedException('Invalid email or password');
      }

      const isPasswordValid = await this.verifyPassword(password, user.password);

      if (!isPasswordValid) {
        throw new UnauthorizedException('Invalid email or password');
      }

      if (user.status === UserStatus.SUSPENDED) {
        throw new UnauthorizedException('Account has been suspended');
      }

      if (user.status === UserStatus.INACTIVE) {
        throw new UnauthorizedException('Account is inactive');
      }

      await this.prisma.user.update({
        where: { id: user.id },
        data: { 
          lastLoginAt: new Date(),
          lastLoginIp: metadata?.ipAddress,
        },
      });

      const tokenFamily = this.generateTokenFamily();
      const tokens = await this.generateTokens(user, tokenFamily);
      await this.saveRefreshToken(user.id, tokens.refreshToken, tokenFamily, metadata);

      this.logger.log(`User logged in successfully: ${user.email}`);

      return {
        user: this.sanitizeUser(user),
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      this.logger.error('Login failed', error);
      throw new InternalServerErrorException('Failed to login');
    }
  }

  /**
   * Refresh access token with token rotation
   * This implements refresh token rotation for enhanced security:
   * 1. Each refresh creates a new token pair
   * 2. Old refresh token is immediately revoked
   * 3. Reuse detection: if revoked token is used, revoke entire token family
   */
  async refreshToken(
    refreshToken: string,
    metadata?: TokenMetadata,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    try {
      const payload = await this.verifyRefreshToken(refreshToken);

      const tokenRecord = await this.prisma.refreshToken.findUnique({
        where: { token: refreshToken },
        include: {
          user: true,
        },
      });

      if (!tokenRecord) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      if (tokenRecord.expiresAt < new Date()) {
        await this.revokeToken(tokenRecord.id);
        throw new UnauthorizedException('Refresh token expired');
      }

      if (tokenRecord.revokedAt) {
        this.logger.warn(
          `Refresh token reuse detected for user ${tokenRecord.userId}. ` +
          `Token was revoked at ${tokenRecord.revokedAt}. ` +
          `Revoking entire token family.`
        );

        await this.revokeTokenFamily(tokenRecord.userId, payload.tokenFamily);
        
        throw new UnauthorizedException(
          'Refresh token reuse detected. All tokens have been revoked. Please login again.'
        );
      }

      if (tokenRecord.user.status === UserStatus.SUSPENDED || tokenRecord.user.status === UserStatus.INACTIVE) {
        throw new UnauthorizedException('Account is not active');
      }

      const newTokenFamily = payload.tokenFamily || this.generateTokenFamily();
      const tokens = await this.generateTokens(tokenRecord.user, newTokenFamily);
      
      await this.revokeAndReplaceToken(
        tokenRecord.id,
        tokens.refreshToken,
        tokenRecord.userId,
        newTokenFamily,
        metadata
      );

      this.logger.log(`Token refreshed successfully for user: ${tokenRecord.user.email}`);

      return tokens;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      this.logger.error('Token refresh failed', error);
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  /**
   * Logout user - revoke refresh token(s)
   */
  async logout(userId: string, refreshToken?: string): Promise<void> {
    try {
      if (refreshToken) {
        const tokenRecord = await this.prisma.refreshToken.findUnique({
          where: { token: refreshToken },
        });

        if (tokenRecord) {
          await this.revokeToken(tokenRecord.id);
        }
      } else {
        await this.prisma.refreshToken.updateMany({
          where: { 
            userId,
            revokedAt: null,
          },
          data: {
            revokedAt: new Date(),
          },
        });
      }

      this.logger.log(`User logged out: ${userId}`);
    } catch (error) {
      this.logger.error('Logout failed', error);
      throw new InternalServerErrorException('Failed to logout');
    }
  }

  /**
   * Logout from all devices - revoke all refresh tokens
   */
  async logoutAllDevices(userId: string): Promise<void> {
    try {
      await this.prisma.refreshToken.updateMany({
        where: { 
          userId,
          revokedAt: null,
        },
        data: {
          revokedAt: new Date(),
        },
      });

      this.logger.log(`User logged out from all devices: ${userId}`);
    } catch (error) {
      this.logger.error('Logout all devices failed', error);
      throw new InternalServerErrorException('Failed to logout from all devices');
    }
  }

  /**
   * Request password reset
   */
  async forgotPassword(forgotPasswordDto: ForgotPasswordDto): Promise<{ message: string }> {
    const { email } = forgotPasswordDto;

    try {
      const user = await this.prisma.user.findUnique({
        where: { email: email.toLowerCase() },
      });

      if (!user) {
        return { message: 'If an account exists with this email, a password reset link has been sent.' };
      }

      const resetToken = crypto.randomBytes(32).toString('hex');
      const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');
      const resetPasswordExpires = new Date();
      resetPasswordExpires.setHours(resetPasswordExpires.getHours() + 1);

      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          resetPasswordToken: hashedToken,
          resetPasswordExpires,
        },
      });

      await this.sendPasswordResetEmail(user.email, resetToken);

      this.logger.log(`Password reset requested for user: ${user.email}`);

      return { message: 'If an account exists with this email, a password reset link has been sent.' };
    } catch (error) {
      this.logger.error('Password reset request failed', error);
      throw new InternalServerErrorException('Failed to process password reset request');
    }
  }

  /**
   * Reset password
   */
  async resetPassword(resetPasswordDto: ResetPasswordDto): Promise<{ message: string }> {
    const { token, newPassword } = resetPasswordDto;

    try {
      const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

      const user = await this.prisma.user.findFirst({
        where: {
          resetPasswordToken: hashedToken,
          resetPasswordExpires: {
            gt: new Date(),
          },
        },
      });

      if (!user) {
        throw new BadRequestException('Invalid or expired reset token');
      }

      const hashedPassword = await this.hashPassword(newPassword);

      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          password: hashedPassword,
          resetPasswordToken: null,
          resetPasswordExpires: null,
        },
      });

      await this.prisma.refreshToken.updateMany({
        where: { userId: user.id },
        data: { revokedAt: new Date() },
      });

      this.logger.log(`Password reset successful for user: ${user.email}`);

      return { message: 'Password has been reset successfully' };
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error('Password reset failed', error);
      throw new InternalServerErrorException('Failed to reset password');
    }
  }

  /**
   * Verify email
   */
  async verifyEmail(verifyEmailDto: VerifyEmailDto): Promise<{ message: string }> {
    const { token } = verifyEmailDto;

    try {
      const user = await this.prisma.user.findFirst({
        where: {
          verificationToken: token,
          verificationExpires: {
            gt: new Date(),
          },
        },
      });

      if (!user) {
        throw new BadRequestException('Invalid or expired verification token');
      }

      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          emailVerified: true,
          emailVerifiedAt: new Date(),
          status: UserStatus.ACTIVE,
          verificationToken: null,
          verificationExpires: null,
        },
      });

      this.logger.log(`Email verified for user: ${user.email}`);

      return { message: 'Email verified successfully' };
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error('Email verification failed', error);
      throw new InternalServerErrorException('Failed to verify email');
    }
  }

  /**
   * Resend verification email
   */
  async resendVerificationEmail(email: string): Promise<{ message: string }> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { email: email.toLowerCase() },
      });

      if (!user) {
        return { message: 'If an account exists with this email, a verification email has been sent.' };
      }

      if (user.emailVerified) {
        throw new BadRequestException('Email already verified');
      }

      const verificationToken = crypto.randomBytes(32).toString('hex');
      const verificationExpires = new Date();
      verificationExpires.setHours(verificationExpires.getHours() + 24);

      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          verificationToken,
          verificationExpires,
        },
      });

      await this.sendVerificationEmail(user.email, verificationToken);

      this.logger.log(`Verification email resent to: ${user.email}`);

      return { message: 'If an account exists with this email, a verification email has been sent.' };
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error('Resend verification email failed', error);
      throw new InternalServerErrorException('Failed to resend verification email');
    }
  }

  /**
   * Validate user by ID
   */
  async validateUser(userId: string): Promise<User | null> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user || user.status !== UserStatus.ACTIVE) {
        return null;
      }

      return user;
    } catch (error) {
      this.logger.error('User validation failed', error);
      return null;
    }
  }

  /**
   * Generate token family ID for token rotation chain
   */
  private generateTokenFamily(): string {
    return crypto.randomBytes(16).toString('hex');
  }

  /**
   * Generate access and refresh tokens with token family
   */
  private async generateTokens(
    user: User,
    tokenFamily?: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      tokenFamily: tokenFamily || this.generateTokenFamily(),
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.get<string>('JWT_SECRET') || 'your-secret-key-change-in-production',
      expiresIn: this.configService.get<string>('JWT_EXPIRES_IN') || '15m',
    });

    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.get<string>('JWT_REFRESH_SECRET') || 'your-refresh-secret-key-change-in-production',
      expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') || '7d',
    });

    return { accessToken, refreshToken };
  }

  /**
   * Verify refresh token
   */
  private async verifyRefreshToken(token: string): Promise<JwtPayload> {
    try {
      return await this.jwtService.verifyAsync<JwtPayload>(token, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET') || 'your-refresh-secret-key-change-in-production',
      });
    } catch (error) {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  /**
   * Save refresh token to database
   */
  private async saveRefreshToken(
    userId: string,
    token: string,
    tokenFamily: string,
    metadata?: TokenMetadata,
  ): Promise<void> {
    const expiresIn = this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') || '7d';
    const expiresAt = new Date();
    
    const match = expiresIn.match(/^(\d+)([dhm])$/);
    if (match) {
      const value = parseInt(match[1]);
      const unit = match[2];
      
      switch (unit) {
        case 'd':
          expiresAt.setDate(expiresAt.getDate() + value);
          break;
        case 'h':
          expiresAt.setHours(expiresAt.getHours() + value);
          break;
        case 'm':
          expiresAt.setMinutes(expiresAt.getMinutes() + value);
          break;
      }
    } else {
      expiresAt.setDate(expiresAt.getDate() + 7);
    }

    await this.prisma.refreshToken.create({
      data: {
        userId,
        token,
        expiresAt,
        userAgent: metadata?.userAgent,
        ipAddress: metadata?.ipAddress,
      },
    });
  }

  /**
   * Revoke a refresh token and create replacement
   */
  private async revokeAndReplaceToken(
    oldTokenId: string,
    newToken: string,
    userId: string,
    tokenFamily: string,
    metadata?: TokenMetadata,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.refreshToken.update({
        where: { id: oldTokenId },
        data: {
          revokedAt: new Date(),
          replacedBy: newToken,
        },
      });

      const expiresIn = this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') || '7d';
      const expiresAt = new Date();
      
      const match = expiresIn.match(/^(\d+)([dhm])$/);
      if (match) {
        const value = parseInt(match[1]);
        const unit = match[2];
        
        switch (unit) {
          case 'd':
            expiresAt.setDate(expiresAt.getDate() + value);
            break;
          case 'h':
            expiresAt.setHours(expiresAt.getHours() + value);
            break;
          case 'm':
            expiresAt.setMinutes(expiresAt.getMinutes() + value);
            break;
        }
      } else {
        expiresAt.setDate(expiresAt.getDate() + 7);
      }

      await tx.refreshToken.create({
        data: {
          userId,
          token: newToken,
          expiresAt,
          userAgent: metadata?.userAgent,
          ipAddress: metadata?.ipAddress,
        },
      });
    });
  }

  /**
   * Revoke a single refresh token
   */
  private async revokeToken(tokenId: string): Promise<void> {
    await this.prisma.refreshToken.update({
      where: { id: tokenId },
      data: {
        revokedAt: new Date(),
      },
    });
  }

  /**
   * Revoke all tokens in a token family
   * This is called when token reuse is detected (security breach)
   */
  private async revokeTokenFamily(userId: string, tokenFamily?: string): Promise<void> {
    if (!tokenFamily) {
      await this.prisma.refreshToken.updateMany({
        where: { 
          userId,
          revokedAt: null,
        },
        data: {
          revokedAt: new Date(),
        },
      });
      return;
    }

    const tokens = await this.prisma.refreshToken.findMany({
      where: { userId },
    });

    const tokenIds: string[] = [];
    
    for (const token of tokens) {
      try {
        const payload = await this.jwtService.verifyAsync<JwtPayload>(token.token, {
          secret: this.configService.get<string>('JWT_REFRESH_SECRET') || 'your-refresh-secret-key-change-in-production',
          ignoreExpiration: true,
        });

        if (payload.tokenFamily === tokenFamily) {
          tokenIds.push(token.id);
        }
      } catch (error) {
        continue;
      }
    }

    if (tokenIds.length > 0) {
      await this.prisma.refreshToken.updateMany({
        where: {
          id: { in: tokenIds },
          revokedAt: null,
        },
        data: {
          revokedAt: new Date(),
        },
      });

      this.logger.warn(
        `Revoked ${tokenIds.length} tokens in family ${tokenFamily} for user ${userId}`
      );
    }
  }

  /**
   * Clean up expired refresh tokens
   * This should be called periodically by a cron job
   */
  async cleanupExpiredTokens(): Promise<number> {
    try {
      const result = await this.prisma.refreshToken.deleteMany({
        where: {
          OR: [
            { expiresAt: { lt: new Date() } },
            { 
              revokedAt: { 
                lt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) 
              } 
            },
          ],
        },
      });

      this.logger.log(`Cleaned up ${result.count} expired refresh tokens`);
      return result.count;
    } catch (error) {
      this.logger.error('Failed to cleanup expired tokens', error);
      return 0;
    }
  }

  /**
   * Get active sessions for a user
   */
  async getActiveSessions(userId: string): Promise<Array<{
    id: string;
    createdAt: Date;
    expiresAt: Date;
    userAgent?: string;
    ipAddress?: string;
    isCurrent: boolean;
  }>> {
    try {
      const tokens = await this.prisma.refreshToken.findMany({
        where: {
          userId,
          revokedAt: null,
          expiresAt: { gt: new Date() },
        },
        orderBy: { createdAt: 'desc' },
      });

      return tokens.map(token => ({
        id: token.id,
        createdAt: token.createdAt,
        expiresAt: token.expiresAt,
        userAgent: token.userAgent || undefined,
        ipAddress: token.ipAddress || undefined,
        isCurrent: false,
      }));
    } catch (error) {
      this.logger.error('Failed to get active sessions', error);
      return [];
    }
  }

  /**
   * Revoke a specific session
   */
  async revokeSession(userId: string, sessionId: string): Promise<void> {
    try {
      const token = await this.prisma.refreshToken.findFirst({
        where: {
          id: sessionId,
          userId,
          revokedAt: null,
        },
      });

      if (!token) {
        throw new NotFoundException('Session not found');
      }

      await this.revokeToken(token.id);
      
      this.logger.log(`Session ${sessionId} revoked for user ${userId}`);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error('Failed to revoke session', error);
      throw new InternalServerErrorException('Failed to revoke session');
    }
  }

  /**
   * Hash password using bcrypt
   */
  private async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, this.saltRounds);
  }

  /**
   * Verify password using bcrypt
   */
  private async verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword);
  }

  /**
   * Send verification email
   */
  private async sendVerificationEmail(email: string, token: string): Promise<void> {
    const verificationUrl = `${this.configService.get('APP_URL')}/verify-email?token=${token}`;
    
    const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Verify Your Email</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <h1 style="color: #4F46E5;">Verify Your Email Address</h1>
    <p>Thank you for registering! Please click the button below to verify your email address:</p>
    <div style="margin: 30px 0;">
      <a href="${verificationUrl}" style="background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
        Verify Email
      </a>
    </div>
    <p>Or copy and paste this link into your browser:</p>
    <p style="word-break: break-all; color: #666;">${verificationUrl}</p>
    <p style="margin-top: 30px; color: #666; font-size: 14px;">
      This link will expire in 24 hours. If you didn't create an account, please ignore this email.
    </p>
  </div>
</body>
</html>
    `;

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `verify-email-${email}-${timestamp}.html`;
    const filepath = path.join(this.fallbackEmailDir, filename);

    fs.writeFileSync(filepath, emailHtml);

    this.logger.log(`Verification email saved to: ${filepath}`);
  }

  /**
   * Send password reset email
   */
  private async sendPasswordResetEmail(email: string, token: string): Promise<void> {
    const resetUrl = `${this.configService.get('APP_URL')}/reset-password?token=${token}`;
    
    const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Reset Your Password</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <h1 style="color: #4F46E5;">Reset Your Password</h1>
    <p>You requested a password reset. Click the button below to reset your password:</p>
    <div style="margin: 30px 0;">
      <a href="${resetUrl}" style="background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
        Reset Password
      </a>
    </div>
    <p>Or copy and paste this link into your browser:</p>
    <p style="word-break: break-all; color: #666;">${resetUrl}</p>
    <p style="margin-top: 30px; color: #666; font-size: 14px;">
      This link will expire in 1 hour. If you didn't request a password reset, please ignore this email.
    </p>
  </div>
</body>
</html>
    `;

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `password-reset-${email}-${timestamp}.html`;
    const filepath = path.join(this.fallbackEmailDir, filename);

    fs.writeFileSync(filepath, emailHtml);

    this.logger.log(`Password reset email saved to: ${filepath}`);
  }

  /**
   * Sanitize user object - remove sensitive fields
   */
  private sanitizeUser(user: User): any {
    const { password, resetPasswordToken, resetPasswordExpires, verificationToken, verificationExpires, ...sanitized } = user;
    return sanitized;
  }
}
