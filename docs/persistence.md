# Saved progress and preferences

Sign in to the same account on another device to recover your settings. A local
Supabase account and a hosted account have separate saves, even when they use
the same email address.

| What you change | What returns on your next visit |
| --- | --- |
| Character | Your active character and the last outfit you equipped on each character |
| Runes | The last build the room accepted, including a cleared or partially filled path |
| Weapon | Your equipped weapon, including unarmed |
| [Fishing and Quinch Coins](fishing.md) | Your balance, raw and cooked stacks, discovered species and six hotbar assignments |
| Game audio | Mute, music, ambience and effects levels, applied before playback starts |
| Camera | Walking camera distance and your last 2×, 4×, 8× or 16× sniper magnification |
| Map | Your pinned destination if it still exists, plus all eight High Street stamp slots |
| Location | Your last safe position and floor, plus your [spawn beacon](battle.md) and its remaining HP |

Your microphone starts muted every time. Fullscreen, pointer lock, scope use,
preview outfits, unapplied rune edits, menu tabs, map pan and zoom, live vehicle
searches, chat drafts and voice recordings stay out of your save. Health,
temporary buffs, cooldowns, vehicles, kills and deaths belong to the current
visit. Leaving during a cast, meal or cooking timer cancels the action. If you
were holding food or the rod, you return with empty hands and keep the item.

## Existing accounts

For your first visit after the update, use the browser where you played before.
If your account has no saved preferences yet, the game imports that account's
local character, outfits, runes, stamps and sound levels. First-time players
receive the defaults. If an old tab connects first, it can only send the
active outfit and runes. The first updated browser fills in the remaining
outfits and sound levels and merges stamps. Outfits equipped in the meantime
stay saved. Later visits use PostgreSQL even if a browser has older choices,
blocks local storage or has no local game data.

## How saves work

The [room](../server/room.ts) loads a traveler by authenticated account ID.
It sends a private settings message alongside the initial world snapshot. The
player's visible outfit, weapon and combat stats continue to use normal world
updates. The [validator](../server/preferences.ts) accepts personal controls
separately from game actions. Only successful actions change the saved loadout
or earn stamps after import.

The room stores inventory in the existing `travelers.preferences` JSONB column.
Older saves start with zero coins, all default weapons and a Fishing Rod.
Only the [server](../server/economy.ts) changes balances, fish stacks and
discoveries. Neither the browser import nor a settings update can replace them.
Other players see the held item and fishing pose. They receive no wallet or pack contents.

The [browser](../client/src/preferences/profile.ts) sends the first setting
change immediately and merges continuous adjustments at 200 ms intervals. It
flushes pending changes on page hide and before leaving the world. The room
groups changed accounts into one database write after 1.5 seconds. Movement
retains its 10-second autosave. Disconnects and room disposal flush pending
saves. A failed write remains queued for the next save while the room lives.
Affected players see one private warning while saving is delayed. A successful
retry for their account clears it.

When the room shuts down, it makes a final save. A quick failure can trigger
two retries, after 250 ms and then 1 second. No new retry starts once the
2-second retry window expires. An in-flight query can still take longer.
A replacement room in the same process waits for that work to finish before
loading a traveler. A hard crash or prolonged database outage can still lose
uncommitted changes. The server logs the number of unsaved travelers if the
final attempts fail.

## Migration and checks

Apply the migration before rolling out the new server. Use the command matching
your [hosting setup](hosting.md).

| Database | Command | Migration |
| --- | --- | --- |
| PostgreSQL with Better Auth | `pnpm db:migrate` | [Prisma](../prisma/migrations/20261230000000_traveler_preferences/migration.sql) |
| Local Supabase | `pnpm exec supabase migration up` | [Supabase](../supabase/migrations/20261230000000_traveler_preferences.sql) |

Run `pnpm db:generate` to refresh the Node and Worker clients. The nullable
`travelers.preferences` JSONB column leaves old positions and beacons intact.
SQL NULL marks an account awaiting its first import. A temporary server-side
`unimportedSkins` list tracks partial imports from old tabs. The first updated
browser completes the import and clears the list. No new environment variables
are required.

Run `pnpm test` for validation, account isolation, retry and room tests.
`pnpm test:db` uses Docker to check migration, sign-out, login, copying saves,
and rejoining a local Cloudflare Worker after room disposal.

See the [full-room check](performance.md#full-room-check) for timing results
and instructions to compare ten concurrent players with and without repeated
settings changes.
