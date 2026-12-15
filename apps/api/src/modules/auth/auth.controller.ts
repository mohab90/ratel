import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthRequest } from './auth.types';
import { AuthService } from './auth.service';
import { AuthGuard } from './auth.guard';
import { RefreshTokenDto, RequestOtpDto, VerifyOtpDto } from './auth.dto';
import { Throttle } from '@nestjs/throttler';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('otp/request')
  @Throttle({ short: { ttl: 60000, limit: 5 } })
  requestOtp(@Body() dto: RequestOtpDto): ReturnType<AuthService['requestOtp']> {
    return this.auth.requestOtp(dto);
  }

  @Post('otp/verify')
  @Throttle({ short: { ttl: 60000, limit: 10 } })
  verifyOtp(@Body() dto: VerifyOtpDto): ReturnType<AuthService['verifyOtp']> {
    return this.auth.verifyOtp(dto);
  }

  @Post('refresh')
  refresh(@Body() dto: RefreshTokenDto): ReturnType<AuthService['refresh']> {
    return this.auth.refresh(dto);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  @Post('logout')
  logout(@Req() request: AuthRequest): ReturnType<AuthService['logout']> {
    return this.auth.logout(request.user);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  @Get('me')
  me(@Req() request: AuthRequest): AuthRequest['user'] {
    return request.user;
  }
}

