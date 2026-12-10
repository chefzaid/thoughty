import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '@/modules/auth/guards';
import { CurrentUser, AuthenticatedUser } from '@/common/decorators';
import { SuccessResponseDto } from '@/common/dto';
import { writersDayOr } from '@/common/utils/writers-day.util';
import {
  GroupMentionsQueryDto,
  MarkPersonContactedDto,
  MentionsByMonthResponseDto,
  MentionsOverTimeResponseDto,
  MergePersonDto,
  PersonListResponseDto,
  PersonMentionsQueryDto,
  PersonResponseDto,
  UpdatePersonDto,
} from './dto';
import { PeopleService } from './people.service';
import { MOST_MENTIONED_PEOPLE } from './person-mentions';
import { PersonMentionsService } from './person-mentions.service';

const MENTIONS_SUMMARY =
  'month by month over the last 12 months and year by year, with the average mood of those entries, up to the writer’s day';

@ApiTags('People')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('people')
export class PeopleController {
  constructor(
    private readonly peopleService: PeopleService,
    private readonly personMentionsService: PersonMentionsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List the people the writer mentions with @handle, by name, with how many entries mention each' })
  @ApiResponse({ status: 200, description: 'People and the limit', type: PersonListResponseDto })
  async list(@CurrentUser() user: AuthenticatedUser): Promise<PersonListResponseDto> {
    return this.peopleService.list(user.userId);
  }

  @Get('mentions-over-time')
  @ApiOperation({ summary: `How many entries mention anyone in one of the writer’s groups (each entry once), ${MENTIONS_SUMMARY}` })
  @ApiResponse({ status: 200, description: 'The group’s mentions over time', type: MentionsOverTimeResponseDto })
  @ApiResponse({ status: 400, description: 'A missing or blank group, a group name over 40 characters, or a day that is not the writer’s' })
  async groupMentions(@CurrentUser() user: AuthenticatedUser, @Query() query: GroupMentionsQueryDto): Promise<MentionsOverTimeResponseDto> {
    return this.personMentionsService.forGroup(user.userId, query.group, writersDayOr(query.today));
  }

  @Get('mentions-by-month')
  @ApiOperation({
    summary: `How many entries mention each of the writer’s ${MOST_MENTIONED_PEOPLE} most mentioned people, month by month since their first mention, up to the writer’s day`,
  })
  @ApiResponse({ status: 200, description: 'The most mentioned people’s months', type: MentionsByMonthResponseDto })
  @ApiResponse({ status: 400, description: 'A day that is not the writer’s' })
  async mentionsByMonth(@CurrentUser() user: AuthenticatedUser, @Query() query: PersonMentionsQueryDto): Promise<MentionsByMonthResponseDto> {
    return { people: await this.personMentionsService.mostMentioned(user.userId, writersDayOr(query.today)) };
  }

  @Get(':id/mentions-over-time')
  @ApiOperation({ summary: `How many entries mention a person, ${MENTIONS_SUMMARY}` })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'The person’s mentions over time', type: MentionsOverTimeResponseDto })
  @ApiResponse({ status: 400, description: 'A day that is not the writer’s' })
  @ApiResponse({ status: 404, description: 'Person not found' })
  async personMentions(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Query() query: PersonMentionsQueryDto,
  ): Promise<MentionsOverTimeResponseDto> {
    return this.personMentionsService.forPerson(user.userId, id, writersDayOr(query.today));
  }

  @Patch(':id')
  @ApiOperation({
    summary:
      'Change the name shown for a person, their birthday and anniversaries, their reach-out reminder, their last contact, ' +
      'the writer’s notes on them and the groups they belong to; ' +
      'their handles and the entries’ text stay as they are',
  })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Person saved', type: PersonResponseDto })
  @ApiResponse({
    status: 400,
    description:
      'Invalid name, reminder, notes (more than 2,000 characters), groups (more than 10, or a name over 40 characters) or ' +
      'dates (more than 10, or a label over 40 characters), a date that cannot be (PERSON_DATE_INVALID, PERSON_DATE_YEAR_INVALID, ' +
      'PERSON_DATE_IN_FUTURE), a second birthday (PERSON_DATE_BIRTHDAY_TWICE), ' +
      'or a last contact after today (PERSON_CONTACT_IN_FUTURE)',
  })
  @ApiResponse({ status: 404, description: 'Person not found' })
  async update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePersonDto,
  ): Promise<PersonResponseDto> {
    return this.peopleService.update(user.userId, id, dto);
  }

  @Post(':id/contacted')
  @HttpCode(200)
  @ApiOperation({ summary: 'Record the writer’s day as the last contact with a person, which ends a reach-out reminder until it is due again' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Person saved', type: PersonResponseDto })
  @ApiResponse({ status: 400, description: '`today` is not the writer’s current day' })
  @ApiResponse({ status: 404, description: 'Person not found' })
  async markContacted(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: MarkPersonContactedDto,
  ): Promise<PersonResponseDto> {
    return this.peopleService.markContacted(user.userId, id, dto.today);
  }

  @Post(':id/merge')
  @HttpCode(200)
  @ApiOperation({ summary: 'Merge a duplicate into this person: its handles and entries move here, its notes, groups and dates follow theirs, then it is deleted' })
  @ApiParam({ name: 'id', type: Number, description: 'The person kept' })
  @ApiResponse({ status: 200, description: 'The person kept, with the duplicate merged in', type: PersonResponseDto })
  @ApiResponse({ status: 400, description: 'A person cannot be merged into themselves' })
  @ApiResponse({ status: 404, description: 'Person not found' })
  async merge(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: MergePersonDto,
  ): Promise<PersonResponseDto> {
    return this.peopleService.merge(user.userId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a person: their entries are unlinked and keep their text' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Person deleted', type: SuccessResponseDto })
  @ApiResponse({ status: 404, description: 'Person not found' })
  async delete(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseIntPipe) id: number): Promise<SuccessResponseDto> {
    return this.peopleService.delete(user.userId, id);
  }
}
