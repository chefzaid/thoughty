import { followEachOther, inPublicFeed, notBlockedEitherWay } from './conversations.sql';

/**
 * The SQL behind message requests, with the reader as `$1`. A writer may send one first message to a writer they
 * do not follow each other with, when that writer accepts message requests and shares publicly: they have an
 * entry in the public feed, so the sender can see them there (the rule for following them).
 */

/**
 * The writer `$2` the reader may write to, while neither blocked the other and their account is not deleted:
 * whether they follow each other, whether they take a message request from the reader, and the one-to-one
 * conversation the two already have, with where its request stands.
 */
export const WRITE_TARGET_SQL = `
  SELECT ${followEachOther('u.id')} AS mutual,
         (u.message_requests_enabled AND EXISTS (
           SELECT 1 FROM entries e WHERE e.user_id = u.id AND ${inPublicFeed('e')}
         )) AS takes_request,
         c.id AS conversation_id, c.request_status, c.requested_by_id
    FROM users u
    LEFT JOIN conversations c ON NOT c.is_group
     AND c.direct_low_id = LEAST($1::int, u.id) AND c.direct_high_id = GREATEST($1::int, u.id)
   WHERE u.id = $2 AND u.deleted_at IS NULL AND ${notBlockedEitherWay('u.id')}
`;

/**
 * Makes every message request of the writer `$1`, sent or received, waiting or declined, an ordinary conversation
 * once its two writers follow each other, both follows approved. An accepted one stays accepted.
 */
export const SETTLE_MESSAGE_REQUESTS_SQL = `
  UPDATE conversations c
     SET request_status = NULL, requested_by_id = NULL
   WHERE c.request_status IN ('pending', 'declined')
     AND $1::int IN (c.direct_low_id, c.direct_high_id)
     AND EXISTS (
       SELECT 1 FROM user_follows fl
        WHERE fl.follower_id = c.direct_low_id AND fl.followed_id = c.direct_high_id AND fl.status = 'approved'
     )
     AND EXISTS (
       SELECT 1 FROM user_follows fh
        WHERE fh.follower_id = c.direct_high_id AND fh.followed_id = c.direct_low_id AND fh.status = 'approved'
     )
`;

/** The message request `c` waits for the reader: sent to them, not accepted or declined yet. */
export const REQUEST_RECEIVED = `c.request_status = 'pending' AND c.requested_by_id <> $1`;
