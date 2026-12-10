/**
 * Every machine-readable `code` the API sends in an error body, with the English `message` it sends by default.
 * Clients translate by `code` and fall back to `message`, so a code never changes meaning once released;
 * docs/architecture.md lists them. A call site may send a more specific message (with numbers or names) under
 * the same code.
 */
export const API_ERROR_MESSAGES = {
  // Generic codes, given by status to errors thrown without one (Nest's validation pipe, guards, rate limits).
  VALIDATION_FAILED: 'The request is invalid',
  UNAUTHORIZED: 'Unauthorized',
  FORBIDDEN: 'Forbidden',
  NOT_FOUND: 'Not found',
  CONFLICT: 'Conflict',
  PAYLOAD_TOO_LARGE: 'Payload too large',
  RATE_LIMITED: 'Too many requests',
  SERVICE_UNAVAILABLE: 'Service unavailable',
  BAD_GATEWAY: 'Bad gateway',
  INTERNAL_ERROR: 'Internal server error',
  // A feature switched off by its runtime flag (`ai`, `bookConverter`, `cloudSync`, `lifeErp`, `publicSharing`, `sharedDiaries`); 503.
  FEATURE_DISABLED: 'This feature is turned off for now',

  // Sign-in, registration and sessions.
  AUTH_INVALID_CREDENTIALS: 'Invalid email or password',
  AUTH_ACCOUNT_DELETED: 'This account has been deleted. Please contact support if you believe this is a mistake.',
  AUTH_EMAIL_TAKEN: 'Email already registered',
  AUTH_USERNAME_TAKEN: 'Username already taken',
  AUTH_INVALID_REQUEST: 'Invalid auth request',
  AUTH_INVALID_TOKEN: 'Invalid token payload',
  AUTH_GOOGLE_NOT_CONFIGURED: 'Google sign-in is not configured on this server',
  AUTH_GOOGLE_INVALID_CREDENTIAL: 'Invalid Google credential',
  AUTH_GOOGLE_EMAIL_UNVERIFIED: 'Google account email is missing or unverified',
  AUTH_KEYCLOAK_TOKEN_MISSING: 'Keycloak access token is missing',
  AUTH_KEYCLOAK_TOKEN_INVALID: 'Invalid Keycloak access token',
  AUTH_KEYCLOAK_IDENTITY_INCOMPLETE: 'Keycloak identity is incomplete or unverified',
  AUTH_REFRESH_TOKEN_MISSING: 'Refresh token is missing',
  AUTH_REFRESH_TOKEN_INVALID: 'Invalid refresh token',
  AUTH_REFRESH_TOKEN_EXPIRED: 'Refresh token expired or revoked',
  AUTH_SESSION_NOT_FOUND: 'Session not found',
  AUTH_SESSION_IS_CURRENT: 'Use logout to end the current session',
  AUTH_CURRENT_REFRESH_TOKEN_REQUIRED: 'Current refresh token is required',
  USER_NOT_FOUND: 'User not found',

  // Password, account deletion and email verification.
  AUTH_INVALID_PASSWORD: 'Invalid password',
  AUTH_PASSWORD_REQUIRED: 'Password is required to delete account',
  AUTH_PASSWORD_NOT_SET: 'Cannot change password for OAuth accounts without existing password',
  AUTH_CURRENT_PASSWORD_INCORRECT: 'Current password is incorrect',
  AUTH_WEAK_PASSWORD:
    'Password must be at least 8 characters, with an uppercase and a lowercase letter, a number and one of !@#$%^&*(),.?":{}|<>',
  AUTH_INVALID_RESET_TOKEN: 'Invalid or expired reset token',
  AUTH_INVALID_VERIFICATION_TOKEN: 'Invalid or expired verification token',
  AUTH_INVALID_SIGN_UP_TOKEN: 'Invalid, expired, or already used sign-up link',
  AUTH_EMAIL_UNDELIVERABLE: 'No email can reach this address. Enter an address you can read.',
  AUTH_EMAIL_ALREADY_SET: 'This account already has an email address.',
  AUTH_EMAIL_MISSING: 'Add an email address to your account first.',
  EMAIL_DELIVERY_NOT_CONFIGURED: 'Email delivery is not configured.',

  // Two-factor authentication.
  AUTH_2FA_PASSWORD_ACCOUNTS_ONLY: 'Email two-factor authentication is available for password accounts only.',
  AUTH_2FA_EMAIL_NOT_VERIFIED: 'Verify your email before enabling two-factor authentication.',
  AUTH_2FA_ALREADY_ENABLED: 'Two-factor authentication is already enabled.',
  AUTH_2FA_NOT_ENABLED: 'Two-factor authentication is not enabled.',
  AUTH_2FA_CODE_NOT_SENT: 'Unable to send the verification code.',
  AUTH_2FA_INVALID_CHALLENGE: 'Invalid or expired two-factor challenge.',
  AUTH_INVALID_2FA_CODE: 'Invalid or expired verification code.',
  AUTH_2FA_CHALLENGE_USED: 'Two-factor challenge has already been used.',
  AUTH_2FA_UNAVAILABLE: 'Two-factor authentication is unavailable.',

  // Entries, tags, revisions and task lists.
  ENTRY_NOT_FOUND: 'Entry not found',
  ENTRIES_NOT_FOUND: 'No matching entries found',
  ENTRY_PIN_LIMIT_REACHED: 'Pinned entry limit reached',
  ENTRY_REVISION_NOT_FOUND: 'Revision not found',
  ENTRY_TASKS_MARKDOWN_ONLY: 'Only Markdown entries have task lists',
  ENTRY_TASK_CHANGED: 'That line is no longer a task. Reload the entry and try again.',
  ENTRY_TASK_STALE: 'That task changed in its entry since the list was loaded. Check the list and try again.',
  ENTRY_SEALED: 'This entry is sealed as a time capsule until it opens',
  ENTRY_NOT_SEALED: 'This entry is not sealed',
  ENTRY_RANDOM_NO_MATCH: 'No entry matches these filters',
  ENTRY_READER_NO_MATCH: 'No entry to read with these filters',
  ENTRY_READER_NOT_FOUND: 'This entry is not among the entries being read',
  ENTRY_CHAT_NO_MATCH: 'No entry to discuss with these filters',
  TIME_CAPSULE_DATE_INVALID: 'Choose an opening date from tomorrow up to 50 years ahead',
  REREAD_DATE_INVALID: 'Choose a day to reread it from tomorrow up to 50 years ahead',
  TAG_RENAME_SAME_NAME: 'New tag name must be different',
  TAG_NOT_FOUND: 'No entries found with that tag',
  RECYCLE_BIN_ENTRIES_NOT_FOUND: 'No matching entries in the recycle bin',

  // The PIN lock of diaries and entries.
  CONTENT_LOCKED: 'This is locked. Unlock it with your PIN.',
  CONTENT_LOCKED_PRIVATE: 'Locked diaries and entries stay private',
  CONTENT_PIN_NOT_SET: 'Set a PIN in your profile first',
  CONTENT_PIN_INCORRECT: 'Wrong PIN',
  CONTENT_PIN_BLOCKED: 'Too many wrong PINs. Try again later.',
  CONTENT_PIN_PROOF_REQUIRED: 'Enter your current PIN or your account password',

  // Diaries and settings.
  DIARY_NOT_FOUND: 'Diary not found',
  DIARY_NAME_TAKEN: 'A diary with this name already exists',
  DIARY_DEFAULT_NOT_DELETABLE: 'Cannot delete the default diary',
  // 403: an AI feature asked for an entry, a file or the memoir of a diary whose AI privacy mode is off.
  DIARY_AI_OFF: 'AI is off in this diary',
  // 403: an AI request about an entry or the text of a diary that asks before each AI request, sent without `aiConsent`.
  DIARY_AI_CONSENT_REQUIRED: 'This diary asks before each AI request: confirm what is sent first',
  // 403: an AI request to Thoughty's provider about an entry or the text of a diary set to the writer's own model, whose
  // AI actions go from the browser to that model only.
  DIARY_AI_LOCAL: 'This diary uses only your own AI model: Thoughty does not send its text to its AI provider',
  SETTINGS_RESERVED: 'Settings cannot be changed here',
  // 400: `POST /api/config` with an `entryTemplates` setting that is not a JSON list of templates.
  ENTRY_TEMPLATES_INVALID: 'Custom entry templates must be a JSON list of templates',
  ENTRY_TEMPLATE_NAME_TOO_LONG: 'A template name can be up to 100 characters',

  // Saved searches.
  SAVED_SEARCH_NOT_FOUND: 'Saved search not found',
  SAVED_SEARCH_NAME_TAKEN: 'A saved search with this name already exists',
  SAVED_SEARCH_LIMIT_REACHED: 'Saved search limit reached',

  // Composer drafts.
  COMPOSER_DRAFT_CONFLICT: 'The draft was changed on another device',

  // Private share links.
  SHARE_LINK_NOT_FOUND: 'This link is not available',
  SHARE_LINK_LIMIT_REACHED: 'Share link limit reached',
  SHARE_LINK_EXPIRY_INVALID: 'Choose an expiry from one hour up to a year ahead',

  // Personal access tokens and the public API (`/api/v1`).
  ACCESS_TOKEN_NOT_FOUND: 'Access token not found',
  ACCESS_TOKEN_LIMIT_REACHED: 'Access token limit reached',
  ACCESS_TOKEN_INVALID: 'The access token is missing, unknown, revoked or expired',
  ACCESS_TOKEN_SCOPE_MISSING: 'The access token does not allow this',

  // Life eras.
  LIFE_ERA_NOT_FOUND: 'Life era not found',
  LIFE_ERA_NAME_TAKEN: 'A life era with this name already exists',
  LIFE_ERA_LIMIT_REACHED: 'Life era limit reached',
  LIFE_ERA_DATES_INVALID: 'A life era cannot end before it starts',

  // Life ERP (ADR 0029): areas, sub-areas, metrics and their values.
  LIFE_AREA_NOT_FOUND: 'Life area not found',
  LIFE_AREA_NAME_TAKEN: 'An area with this name already exists',
  LIFE_AREA_LIMIT_REACHED: 'Area limit reached',
  LIFE_SUB_AREA_NOT_FOUND: 'Sub-area not found in this area',
  LIFE_SUB_AREA_NAME_TAKEN: 'A sub-area with this name already exists in this area',
  LIFE_SUB_AREA_LIMIT_REACHED: 'Sub-area limit reached for this area',
  LIFE_METRIC_NOT_FOUND: 'Metric not found',
  LIFE_METRIC_NAME_TAKEN: 'A metric with this name already exists in this area',
  LIFE_METRIC_LIMIT_REACHED: 'Metric limit reached for this area',
  LIFE_METRIC_SCALE_INVALID: 'This scale or range is not valid for the metric',
  LIFE_METRIC_HAS_VALUES: 'A metric with values cannot change its type, frequency or unit of time',
  LIFE_METRIC_VALUES_OUT_OF_RANGE: 'Some of the metric’s values fall outside this range or these options',
  LIFE_METRIC_ARCHIVED: 'An archived metric keeps its values as they are',
  LIFE_ORDER_INVALID: 'The new order must list every item once',
  LIFE_PERIOD_INVALID: 'This period does not match the metric’s frequency',
  LIFE_VALUE_OUT_OF_RANGE: 'This value is not one the metric takes',
  LIFE_TEMPLATE_UNKNOWN: 'This area or metric is not in the templates',
  LIFE_SCALE_NOT_FOUND: 'Scale not found',
  LIFE_SCALE_NAME_TAKEN: 'A scale with this name already exists',
  LIFE_SCALE_LIMIT_REACHED: 'Scale limit reached',
  LIFE_DATES_INVALID: 'These dates are not valid: the end comes before the start, or a year is outside 1900 to 2100',
  LIFE_METRIC_SUCCEEDED: 'This metric already has a successor',
  LIFE_LOG_NOT_FOUND: 'Log not found',
  LIFE_LOG_NAME_TAKEN: 'A log with this name already exists in this area',
  LIFE_LOG_LIMIT_REACHED: 'Log limit reached for this area',
  LIFE_LOG_ARCHIVED: 'An archived log keeps its items as they are',
  LIFE_LOG_FIELD_NOT_FOUND: 'Log field not found',
  LIFE_LOG_FIELD_NAME_TAKEN: 'A field with this name already exists in this log',
  LIFE_LOG_FIELD_LIMIT_REACHED: 'Field limit reached for this log',
  LIFE_LOG_FIELD_HAS_VALUES: 'A field that items fill cannot change its type',
  LIFE_LOG_ITEM_NOT_FOUND: 'Log item not found',
  LIFE_LOG_ITEM_LIMIT_REACHED: 'Item limit reached for this log',
  LIFE_LOG_VALUE_INVALID: 'This value is not one the field takes',
  LIFE_ENTRY_LINK_NOT_FOUND: 'Note link not found',
  LIFE_ENTRY_LINK_LIMIT_REACHED: 'Note limit reached for this value or entry',
  LIFE_COUNTER_SOURCE_REQUIRED: 'A counter counts the entries of at least one tag, person or group',
  LIFE_COUNTER_COUNTED: 'This period has entries: the counter counts them itself',
  LIFE_MOOD_RECORDED: 'This period has entries with a mood: the mood metric averages them itself',
  LIFE_REFLECTION_LIMIT_REACHED: 'Reflection limit reached for this day',
  LIFE_REFLECTION_NOT_FOUND: 'Reflection not found',
  LIFE_FORMULA_INVALID: 'This formula cannot be calculated',
  LIFE_FORMULA_LOOP: 'This formula would read itself through other formulas',
  LIFE_FORMULA_CALCULATED: 'A formula is calculated from other metrics: its values are not typed',
  LIFE_METRIC_USED_IN_FORMULA: 'A formula reads this metric: change the formula first',
  LIFE_LOG_FEED_INVALID: 'A log metric counts the items of one of your logs, or sums one of its number or amount fields',
  LIFE_LOG_FED: 'This period has items in the log: the metric adds them up itself',
  LIFE_LOG_FEEDS_METRIC: 'A metric is fed by this log or field: change the metric first',
  LIFE_METRIC_TARGET_INVALID: 'A target is a value the metric takes, on a metric holding numbers where one way is better',
  LIFE_METRIC_HABIT_INVALID: 'Only a daily or weekly yes or no metric is a habit',
  LIFE_METRIC_PLAN_INVALID: 'A week’s program plans a daily yes or no, or a number of days counted weekly or less often',
  LIFE_GOAL_NOT_FOUND: 'Goal not found',
  LIFE_GOAL_INVALID: 'This goal cannot be measured: check what it measures and its span',
  LIFE_GOAL_LIMIT_REACHED: 'Goal limit reached',
  LIFE_DASHBOARD_NOT_FOUND: 'Dashboard not found',
  LIFE_DASHBOARD_LIMIT_REACHED: 'Dashboard limit reached',
  LIFE_WIDGET_NOT_FOUND: 'Widget not found',
  LIFE_WIDGET_LIMIT_REACHED: 'This dashboard holds as many widgets as it can',
  LIFE_WIDGET_INVALID: 'This widget cannot show that: check its metric or log, its chart and its periods',
  LIFE_EVENT_NOT_FOUND: 'This entry is not marked as a life event',
  LIFE_EVENT_LIMIT_REACHED: 'Life event limit reached',
  LIFE_OUTLOOK_LIMIT_REACHED: 'Year outlook limit reached',

  // Imported calendars.
  CALENDAR_FILE_INVALID: 'This file is not a calendar (.ics)',
  CALENDAR_EVENT_LIMIT_REACHED: 'Calendar event limit reached',

  // People mentioned in entries.
  PERSON_NOT_FOUND: 'Person not found',
  PERSON_MERGE_SAME: 'A person cannot be merged into themselves',
  PERSON_DATE_INVALID: 'This day does not exist in that month',
  PERSON_DATE_YEAR_INVALID: 'Write the year with four digits, from 1000',
  PERSON_DATE_IN_FUTURE: 'A date with its year cannot be in the future',
  PERSON_DATE_BIRTHDAY_TWICE: 'A person has one birthday',
  PERSON_CONTACT_IN_FUTURE: 'The last contact cannot be after today',

  // Attachments and audio transcription.
  ATTACHMENT_NOT_FOUND: 'Attachment not found',
  ATTACHMENT_FILE_NOT_FOUND: 'File not found',
  ATTACHMENT_FILE_MISSING: 'No file provided',
  ATTACHMENT_TYPE_NOT_ALLOWED: 'File type is not allowed',
  ATTACHMENT_TOO_LARGE: 'File size exceeds the maximum',
  ATTACHMENT_EXPORT_TOO_LARGE: 'Attachment exceeds the export size limit',
  ATTACHMENT_NOT_AUDIO: 'Only audio attachments can be transcribed',
  ATTACHMENT_CONTENT_MISMATCH: 'The file content does not match its type',
  ATTACHMENT_NOT_VIDEO: 'Only video attachments have a poster frame',
  ATTACHMENT_RANGE_NOT_SATISFIABLE: 'The requested range is outside the file',
  TRANSCRIPTION_FAILED: 'Audio transcription request failed',
  // 403: `PUT /api/attachments/{id}/transcript` for a recording that is not on an entry of a diary set to the writer's
  // own model, the only one whose transcript the browser makes on the device and sends.
  TRANSCRIPT_LOCAL_DIARY_ONLY: 'Only a recording in a diary on your own model takes a transcript made in the browser',
  // 400: a transcript sent by the browser longer than the API keeps (`TRANSCRIPT_MAX_LENGTH`).
  TRANSCRIPT_TOO_LONG: 'The transcript is too long to keep',

  // Import, export and books.
  IMPORT_CONTENT_REQUIRED: 'File content is required',
  IMPORT_FILE_TOO_LARGE: 'File too large',
  IMPORT_TOO_MANY_ENTRIES: 'Too many entries',
  // 400: a file sent as CSV whose first line is not the header of a Thoughty CSV export (generic CSV is not mapped).
  IMPORT_CSV_NOT_THOUGHTY: 'This CSV file is not a Thoughty export: its first line is not Thoughty’s header',
  // 400: a Thoughty CSV file with a quoted field that is never closed (cut short, or edited).
  IMPORT_CSV_INVALID: 'This CSV file is damaged: a quoted field is never closed',
  // 400: a Markdown archive import of a file that is not a ZIP archive the API reads (damaged, encrypted, or compressed
  // another way than stored or deflated).
  IMPORT_ARCHIVE_INVALID: 'This file is not a ZIP archive Thoughty can read',
  // 400: a ZIP archive without one Markdown file with Thoughty's front matter (a `date`).
  IMPORT_ARCHIVE_NOT_THOUGHTY: 'This ZIP file holds no Thoughty entry',
  // 400: a ZIP archive with a path that would leave its folder (absolute, a drive, a backslash or `..`).
  IMPORT_ARCHIVE_UNSAFE: 'This ZIP file holds a path outside its folder',
  // 413: a ZIP archive past the import's limits on files and unpacked sizes (docs/security.md, "Archive imports").
  IMPORT_ARCHIVE_TOO_LARGE: 'This ZIP file holds too many files or unpacks to too much',
  APP_IMPORT_IN_PROGRESS: 'These entries are already being imported',
  BOOK_COVER_INVALID: 'Cover image must be a PNG or JPEG file no larger than 2 MB.',
  BOOK_TOO_LARGE_FOR_VERSION: 'Generated book is too large to save as a version.',
  BOOK_VERSION_NOT_FOUND: 'Book version not found',
  BOOK_SAVED_SEARCH_REQUIRED: 'Choose a saved search to build the book from',
  BOOK_SAVED_SEARCH_SEMANTIC:
    'A book cannot be built from a meaning search. Choose a saved search that matches words instead.',
  BOOK_PICKED_ENTRIES_REQUIRED: 'Pick at least one entry for the book',
  BOOK_PICKED_ENTRIES_LIMIT: 'Too many picked entries for one book',
  BOOK_PICKED_ENTRIES_UNAVAILABLE:
    'Some picked entries no longer exist or are in the recycle bin. Remove them and try again.',
  BOOK_DEDICATION_TOO_LONG: 'The dedication is too long',
  BOOK_EPIGRAPH_TOO_LONG: 'The epigraph is too long',
  BOOK_AI_NARRATIVE_KEY_REQUIRED:
    'AI narrative requires an OpenRouter API key on the server. Disable the AI narrative option to download a plain book.',
  BOOK_AI_DIARY_OFF:
    'This book holds entries from a diary with AI off or set to ask each time. Turn off the AI narrative and chapter framing, or leave that diary out.',
  BOOK_AI_FRAMING_KEY_REQUIRED:
    'AI chapter framing requires an OpenRouter API key on the server. Disable chapter introductions and summaries to generate the book without them.',

  // AI features and the OpenRouter key.
  AI_KEY_NOT_CONFIGURED: 'OpenRouter API key is not configured',
  AI_KEY_REJECTED: 'OpenRouter rejected this API key',
  AI_PERSONAL_KEY_REQUIRED: 'Add a personal OpenRouter API key to view usage',
  AI_CONTENT_REQUIRED: 'Entry content is required',
  AI_TAGGED_ENTRIES_REQUIRED: 'Tagged entries are required for inspiration',
  AI_PROVIDER_FAILED: 'OpenRouter request failed',
  // An admin turned AI off for this writer (Admin › AI access); 403, on every AI request until they turn it back on.
  AI_ACCESS_DISABLED: 'An admin turned AI features off for your account',

  // Cloud sync.
  CLOUD_NOT_CONNECTED: 'Not connected to this cloud provider',
  CLOUD_CONNECTION_EXPIRED: 'Cloud connection expired. Please reconnect.',
  CLOUD_UNKNOWN_PROVIDER: 'Unknown provider',
  CLOUD_PROVIDER_NOT_CONFIGURED: 'This cloud provider is not set up on this server',
  CLOUD_AUTHORIZATION_REJECTED: 'The cloud provider did not accept this sign-in. Please connect again.',
  CLOUD_PROVIDER_FAILED: 'The cloud provider could not complete the request',

  // Guided memoir.
  MEMOIR_UNKNOWN_QUESTION: 'Unknown memoir question',
  MEMOIR_NOT_STARTED: 'The guided memoir has not been started',
  MEMOIR_ALREADY_STARTED: 'The guided memoir is already started',
  MEMOIR_DIARY_REQUIRED: 'Choose a diary for your memoir first',
  MEMOIR_ANSWER_EMPTY: 'Write an answer or attach a recording',
  MEMOIR_ALREADY_ANSWERED: 'This question already has an answer',
  MEMOIR_NO_OPEN_QUESTION: 'This week has no unanswered question to set aside',
  MEMOIR_PHOTO_EMPTY: 'Tell what is happening in the photo',
  MEMOIR_PHOTO_NOT_IMAGE: 'A photo story starts from a JPEG, PNG, GIF or WebP picture',
  MEMOIR_PHOTO_IN_USE: 'This picture is already on an entry',

  // The opt-in emails ("On this day" and the monthly recap).
  ON_THIS_DAY_UNSUBSCRIBE_INVALID: 'This unsubscribe link is not valid',
  EMAIL_UNSUBSCRIBE_INVALID: 'This unsubscribe link is not valid',

  // Stats and the year in review.
  STATS_INVALID_DATE_RANGE: 'The start date must be before or equal to the end date',
  REVIEW_YEAR_EMPTY: 'There are no entries to read in this year',
  REVIEW_MOOD_UNAVAILABLE: 'The mood of the year could not be read right now',
  REVIEW_WEEK_EMPTY: 'There are no entries to read in the past seven days',
  REVIEW_REFLECTION_UNAVAILABLE: 'The week could not be reflected on right now',

  // Social features and feature requests.
  SOCIAL_CANNOT_FOLLOW_SELF: 'You cannot follow yourself',
  SOCIAL_CANNOT_LIKE_OWN_ENTRY: 'You cannot like your own entry',
  SOCIAL_CANNOT_LIKE_OWN_COMMENT: 'You cannot like your own comment',
  SOCIAL_CANNOT_SAVE_OWN_ENTRY: 'You cannot save your own entry',
  SOCIAL_CANNOT_MUTE_SELF: 'You cannot mute yourself',
  SOCIAL_CANNOT_BLOCK_SELF: 'You cannot block yourself',
  COMMENT_NOT_FOUND: 'Comment not found',
  // Followers by approval: only approved followers read a writer's public entries.
  FOLLOW_APPROVAL_REQUIRED: 'Only the followers its writer approved can read this entry',
  FOLLOW_REQUEST_NOT_FOUND: 'This writer has not asked to follow you',
  // Comment controls: who may comment on an entry, and its hidden and pinned comments.
  COMMENTS_CLOSED: 'Comments are closed on this entry',
  COMMENTS_FOLLOWERS_ONLY: 'Only followers of its writer can comment on this entry',
  COMMENT_PIN_HIDDEN: 'Show this comment again before pinning it',
  FEATURE_REQUEST_NOT_FOUND: 'Feature request not found',
  // Entries shared with selected people, and the lists of approved followers to share them with.
  AUDIENCE_REQUIRED: 'Choose at least one person or list to share this entry with',
  AUDIENCE_NOT_FOLLOWER: 'Only your approved followers can be chosen',
  READER_LIST_NOT_FOUND: 'List not found',
  READER_LIST_NAME_TAKEN: 'You already have a list with this name',
  READER_LIST_LIMIT_REACHED: 'You have reached the limit of 50 lists',
  // Messages between writers who follow each other.
  SOCIAL_CANNOT_MESSAGE_SELF: 'You cannot write to yourself',
  CONVERSATION_NOT_FOUND: 'Conversation not found',
  CONVERSATION_READ_ONLY: 'You can write only to a writer who follows you and whom you follow',
  MESSAGE_ENTRY_NOT_PUBLIC: 'Only a public entry, or one shared with selected people, can be shared in a message',
  // An entry shared with selected people goes only to writers it was shared with.
  MESSAGE_ENTRY_NOT_SHARED: 'This entry is not shared with everyone this message would reach',
  MESSAGE_NOT_FOUND: 'Message not found',
  MESSAGE_REQUEST_PENDING: 'Your message request is waiting for this writer to accept it',
  MESSAGE_REQUEST_NOT_FOUND: 'Message request not found',
  // Group conversations: only their creator adds members or renames them, up to 20 writers.
  CONVERSATION_NOT_GROUP: 'This conversation is not a group',
  GROUP_CREATOR_ONLY: 'Only the writer who made this group can do this',
  GROUP_FULL: 'This group already has as many writers as it can hold',
  // An entry's AI chat shared under it (`/api/ai/chat/:entryId/share`, `/api/entries/:entryId/ai-chat`).
  AI_CHAT_NOT_FOUND: 'This entry has no AI chat to share',
  AI_CHAT_ENTRY_PRIVATE: 'Only the AI chat of a public entry, or of one shared with selected people, can be shared',
  AI_CHAT_NOT_SHARED: 'This AI chat is not shared',
  SOCIAL_CANNOT_LIKE_OWN_AI_CHAT: 'You cannot like your own AI chat',
  // Reporting shared entries, and moderating them.
  SHARING_RESTRICTED: 'Moderation has paused sharing on your account for now; you can still write privately',
  PUBLIC_FEED_OFF:
    'Share in the public feed is off in your profile, so your entries cannot be public; you can still share with selected people',
  REPORT_OWN_ENTRY: 'You cannot report your own entry',
  REPORT_ALREADY_SENT: 'You already reported this entry',
  ADMIN_ONLY: 'Only an admin can do this',
  MODERATION_CASE_NOT_FOUND: 'This entry has no open report',
  MODERATION_ACTION_REQUIRED: 'Choose at least one action to uphold the reports, and none to dismiss them',
  MODERATION_DATE_IN_PAST: 'Choose a date in the future',
  MODERATION_WRITER_NOT_FOUND: 'No such writer',
  MODERATION_NOTHING_TO_LIFT: 'This writer is neither suspended nor banned from sharing',
  // The Admin area's AI pages (`/api/admin/ai/...`).
  ADMIN_WRITER_NOT_FOUND: 'No such writer',
  ADMIN_AI_ACCESS_UNCHANGED: 'AI is already in that state for this writer',
  ADMIN_AI_MODEL_NOT_OVERRIDDEN: 'This task has no admin override to clear',
  // The Admin area's app-wide settings (`/api/admin/settings/...`).
  ADMIN_ANNOUNCEMENT_NONE: 'No announcement is published',
  ADMIN_MAINTENANCE_UNCHANGED: 'Read-only maintenance is already off',
  ADMIN_LIMIT_OUT_OF_RANGE: 'This value is outside the limit’s bounds',
  ADMIN_LIMIT_NOT_OVERRIDDEN: 'This limit is already at its default',
  // Read-only maintenance (`PUT /api/admin/settings/maintenance`): every write but a few is refused; 503.
  MAINTENANCE_READ_ONLY: 'Thoughty is read-only for maintenance right now; try again later',
  // The announcement a writer dismisses is no longer the one published.
  ANNOUNCEMENT_NOT_FOUND: 'This announcement is no longer published',

  // The public Contact page form (`POST /api/contact`).
  CONTACT_INVALID_REQUEST: 'This message could not be accepted',
  CONTACT_NOT_CONFIGURED: 'Messages cannot be sent from the Contact page on this server',
  CONTACT_NOT_SENT: 'The message could not be sent. Try again later',

  // Reminders on the writer's devices (`/api/push-subscriptions`).
  PUSH_NOT_CONFIGURED: 'Reminders on devices are not available on this server',
  PUSH_SERVICE_UNSUPPORTED: 'This browser’s push service is not supported',
  PUSH_DEVICE_LIMIT_REACHED: 'Too many devices have reminders on; remove one first',
  PUSH_DEVICE_NOT_FOUND: 'Device not found',

  // Shared diaries (`/api/diaries/:diaryId/members`, `/api/diary-invites`), ADR 0026.
  SHARED_DIARY_FULL: 'This diary already has as many writers as it can hold, invites included',
  SHARED_DIARY_OWNER_ONLY: 'Only the owner of this diary can do this',
  SHARED_DIARY_NOT_SHAREABLE: 'Your default diary, a locked diary and your memoir diary cannot be shared',
  SHARED_DIARY_ALREADY_MEMBER: 'This writer is already in this diary or invited to it',
  // 409: a diary with co-writers or invites cannot be locked, become the default diary or hold the memoir.
  SHARED_DIARY_LOCKED_OUT: 'A shared diary cannot be locked, made your default diary or hold your memoir',
  SHARED_DIARY_INVITE_NOT_FOUND: 'Invite not found',
  // 403: only an entry's writer makes it public or shares it with selected people, pins it or deletes its history.
  SHARED_DIARY_AUTHOR_ONLY: 'Only the writer of this entry can do this',
  // 400: a book holding other members' entries is never woven or framed by AI, which reads only its writer's entries.
  BOOK_AI_SHARED_ENTRIES:
    'This book holds entries other members of a shared diary wrote, which no AI reads but theirs. Turn off the AI narrative and chapter framing.',
  // 409: a saved book holding other members' entries stays with the diary's members.
  BOOK_SHARED_DIARY_PRIVATE: 'A book holding other members’ entries of a shared diary cannot be shared by link',

  // An entry in several diaries (`/api/entries/:id/diaries`, `/api/entries/bulk/diaries`), ADR 0027.
  // 409: a locked diary keeps to itself, and a locked or sealed entry is never shown in a shared diary.
  ENTRY_DIARIES_LOCKED: 'A locked diary’s entries show only in it, and a locked or sealed entry cannot go to a shared diary',
  ENTRY_DIARIES_MEMOIR: 'Your memoir’s diary keeps only the memoir’s entries',
  ENTRY_DIARIES_LIMIT: 'An entry can be shown in at most 10 other diaries',
  // 409: deleting a diary that holds the writer's entries needs their choice for them (`onlyHere`, `alsoElsewhere`).
  DIARY_DELETE_CHOICE_REQUIRED: 'Choose what happens to your entries in this diary before deleting it',
} as const;

export type ApiErrorCode = keyof typeof API_ERROR_MESSAGES;

export const API_ERROR_CODES = Object.keys(API_ERROR_MESSAGES) as ApiErrorCode[];
