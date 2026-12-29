import { Body, Controller, Get, HttpCode, HttpStatus, Post, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { RATE_LIMITS, throttleDefault } from '@/common';
import { AuthenticatedUser, CurrentUser } from '@/common/decorators';
import { SuccessResponseDto } from '@/common/dto';
import {
  AuthResponseDto,
  DisableTwoFactorDto,
  TwoFactorChallengeResponseDto,
  TwoFactorCodeDto,
  TwoFactorResendDto,
  TwoFactorStatusResponseDto,
} from './dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { REFRESH_COOKIE_NOTE, startSession } from './refresh-token-cookie';
import { AuthService, TwoFactorService } from './services';
import { SessionRoute } from './session-route.decorator';

@ApiTags('Authentication')
@Controller('auth')
export class TwoFactorController {
  constructor(
    private readonly authService: AuthService,
    private readonly twoFactorService: TwoFactorService,
  ) {}

  @SessionRoute()
  @Post('two-factor/verify')
  @HttpCode(HttpStatus.OK)
  @Throttle(throttleDefault(RATE_LIMITS.authAttempt))
  @ApiOperation({ operationId: 'AuthController_verifyTwoFactor', summary: 'Verify an email code and finish password login' })
  @ApiResponse({
    status: 200,
    description: `Login completed. ${REFRESH_COOKIE_NOTE}`,
    type: AuthResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Invalid, expired, or already-used challenge' })
  async verifyTwoFactor(
    @Body() dto: TwoFactorCodeDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponseDto> {
    return startSession(res, await this.authService.verifyTwoFactorLogin(dto));
  }

  @SessionRoute()
  @Post('two-factor/resend')
  @HttpCode(HttpStatus.OK)
  @Throttle(throttleDefault(RATE_LIMITS.authAttempt))
  @ApiOperation({ operationId: 'AuthController_resendTwoFactor', summary: 'Replace an active challenge and send a new email code' })
  @ApiResponse({
    status: 200,
    description: 'Replacement single-use challenge',
    type: TwoFactorChallengeResponseDto,
  })
  async resendTwoFactor(@Body() dto: TwoFactorResendDto): Promise<TwoFactorChallengeResponseDto> {
    return this.twoFactorService.resend(dto.challengeToken);
  }

  @Get('two-factor/status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ operationId: 'AuthController_twoFactorStatus', summary: 'Get two-factor availability and current status' })
  @ApiResponse({
    status: 200,
    description: 'Current two-factor status',
    type: TwoFactorStatusResponseDto,
  })
  async twoFactorStatus(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<TwoFactorStatusResponseDto> {
    return this.twoFactorService.status(user.userId);
  }

  @Post('two-factor/setup')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Throttle(throttleDefault(RATE_LIMITS.accountSecurity))
  @ApiOperation({ operationId: 'AuthController_setupTwoFactor', summary: 'Email a code to start enabling two-factor authentication' })
  @ApiResponse({
    status: 201,
    description: 'Single-use setup challenge',
    type: TwoFactorChallengeResponseDto,
  })
  async setupTwoFactor(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<TwoFactorChallengeResponseDto> {
    return this.twoFactorService.startSetup(user.userId);
  }

  @Post('two-factor/enable')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Throttle(throttleDefault(RATE_LIMITS.accountSecurity))
  @ApiOperation({ operationId: 'AuthController_enableTwoFactor', summary: 'Confirm the setup code and enable two-factor authentication' })
  @ApiResponse({ status: 200, description: 'Two-factor authentication enabled', type: SuccessResponseDto })
  async enableTwoFactor(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: TwoFactorCodeDto,
  ): Promise<SuccessResponseDto> {
    return this.twoFactorService.enable(user.userId, dto);
  }

  @Post('two-factor/disable')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Throttle(throttleDefault(RATE_LIMITS.accountSecurity))
  @ApiOperation({ operationId: 'AuthController_disableTwoFactor', summary: 'Disable two-factor authentication after password confirmation' })
  @ApiResponse({ status: 200, description: 'Two-factor authentication disabled', type: SuccessResponseDto })
  @ApiResponse({ status: 401, description: 'Invalid password' })
  async disableTwoFactor(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: DisableTwoFactorDto,
  ): Promise<SuccessResponseDto> {
    return this.twoFactorService.disable(user.userId, dto.password);
  }
}
