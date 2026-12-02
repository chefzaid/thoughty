# ADR 0028: The Public Feed Is On by Default, With an Opt-Out

- Status: Accepted
- Date: 2026-12-02

## Context

Thoughty is a private journal first, with a community feed beside it: followers, likes, comments, saves, a leaderboard and karma ([ADR 0013](./0013-public-social-content-and-moderation.md)). The backlog asked what role the feed should play, since its social side pulls against the promise that a journal is private. The options were to keep the feed opt-in and hidden for new accounts, or to turn sharing toward family and chosen people.

Before this decision, every account was in the feed: the `publicSharing` runtime flag is on unless an operator turns it off ([ADR 0017](./0017-feature-flags-and-entitlements.md)), the menu shows the feed and messages, and nothing per writer could hide them. A writer reached the feed only by making an entry public, and could not leave it except by keeping every entry private.

The owner decided on 2026-12-02: **the feed is on by default**, with followers, likes and the rest, and with an **opt-out** for public entries, not the opposite.

## Decision

- **On by default.** Every account, new or existing, shares in the public feed: the feed, following, likes, comments, saves, the leaderboard and karma are there from the first sign-in, as they already were. Nothing is opt-in or hidden for new accounts; the `publicSharing` flag stays the operator's switch for everyone.
- **Entries stay private by default.** Being in the feed is not the same as writing in public. A new entry is private (`defaultVisibility` is `private`, and a diary's default is private), and only the writer makes one public, entry by entry, in bulk, or with a diary or profile default they chose. The landing page and the Privacy Policy say both: private by default, and sharing is the writer's choice.
- **The opt-out: Share in the public feed.** A per-writer switch in **Profile › Public entries** (`users.public_feed`, on by default; `GET`/`PUT /api/feed-participation`). Turning it off:
  - makes every public entry of the writer private, in the archive and the recycle bin too, so restoring one never makes it public again, and turns a public diary default and a public `defaultVisibility` to private; the answer says how many entries changed (`madePrivate`), and the switch asks first;
  - keeps entries shared with selected people as they are: they still reach the approved followers chosen for them. Selected people are an audience the writer named, not the public, so leaving the feed does not take them away. Making every shared entry private would have been simpler, but it would undo choices the writer made about named people;
  - refuses any new public entry or public default with `403 PUBLIC_FEED_OFF` (a create, an edit, the visibility switch, a bulk change, a diary's default), and an import or a saved `defaultVisibility` of `public` comes in private;
  - keeps the writer out of the feed, the leaderboard and karma: the one audience rule (`inFeedFor`) leaves out a public entry whose writer is out of the feed, so even a public row written behind the API's back never shows. Karma only counts engagement on what the feed shows, so the writer's entries stop earning it.
- **What the writer keeps.** A writer out of the feed still reads it, follows, likes, comments, saves, messages and reports. Their own writing is what leaves the feed, not their reading: a like or a comment sits under another writer's entry, where that writer's comment settings and moderation already apply. Nobody new can follow them from the feed, since following needs an entry the follower can see; their followers stay.
- **Turning it back on** restores nothing: the entries made private stay private until the writer makes them public again. Remembering which entries were public would mean keeping a hidden copy of a choice the writer just took back.
- **Existing accounts.** The migration (`1792195200000-public-feed-participation`) adds `users.public_feed` with `true` for every account. No account could leave the feed before, so none chose otherwise, and nothing changes for any of them.

## Consequences

- The privacy promise is "private by default, sharing is your choice", not "private by construction": the landing page, the Privacy Policy and the help centre say so.
- The web hides the public choice wherever it would be refused (the visibility switch, the bulk bar, a diary's default, the year in review's public summary) while the switch is off, and the feed says the writer is not sharing there; the server refuses on its own anyway.
- The data download carries `publicFeed`.
- Revisiting the choice later (a feed hidden for new accounts, or sharing only with chosen people) means changing the column's default and the copy, not the model.
