import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '@/modules/auth/guards';
import { AccountActivityService } from '@/modules/auth/account-activity/account-activity.service';
import { CurrentUser, AuthenticatedUser } from '@/common/decorators';
import { SuccessResponseDto } from '@/common/dto';
import { RATE_LIMITS, throttleDefault } from '@/common/rate-limit.constants';
import {
  CreateShareLinkDto,
  CreatedShareLinkResponseDto,
  ShareLinkListResponseDto,
  ShareLinkTargetQueryDto,
} from './dto';
import { ShareLinksService } from './share-links.service';
import { RequireFeature } from '@/common/feature-flags';

@ApiTags('Share links')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('share-links')
export class ShareLinksController {
  constructor(
    private readonly shareLinksService: ShareLinksService,
    private readonly activity: AccountActivityService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List the unexpired private share links of one of the writer’s entries or book versions' })
  @ApiResponse({ status: 200, description: 'The links, newest first, without their tokens', type: ShareLinkListResponseDto })
  @ApiResponse({ status: 404, description: 'Entry or book version not found' })
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ShareLinkTargetQueryDto,
  ): Promise<ShareLinkListResponseDto> {
    return this.shareLinksService.list(user.userId, query.kind, query.targetId);
  }

  @Post()
  @RequireFeature('publicSharing')
  @Throttle(throttleDefault(RATE_LIMITS.shareLinkWrite))
  @ApiOperation({
    summary: 'Make a private share link for an entry or a book version',
    description: 'The answer carries the link’s token this once; only its hash is kept. A sealed time capsule cannot be shared.',
  })
  @ApiResponse({ status: 201, description: 'Link made', type: CreatedShareLinkResponseDto })
  @ApiResponse({ status: 400, description: 'Invalid expiry or options, or the share link limit is reached' })
  @ApiResponse({ status: 404, description: 'Entry or book version not found' })
  @ApiResponse({
    status: 409,
    description:
      'The entry is sealed as a time capsule, or it (or an entry of the book) is locked (`CONTENT_LOCKED_PRIVATE`), or the book ' +
      'holds other members’ entries of a shared diary (`BOOK_SHARED_DIARY_PRIVATE`)',
  })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateShareLinkDto,
  ): Promise<CreatedShareLinkResponseDto> {
    const created = await this.shareLinksService.create(user.userId, dto);
    await this.activity.record(user.userId, 'share_link_created');
    return created;
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Revoke a private share link: it stops working at once' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Link revoked', type: SuccessResponseDto })
  @ApiResponse({ status: 404, description: 'Share link not found' })
  async revoke(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<SuccessResponseDto> {
    const revoked = await this.shareLinksService.revoke(user.userId, id);
    await this.activity.record(user.userId, 'share_link_revoked');
    return revoked;
  }
}
